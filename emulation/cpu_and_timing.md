# CPU and timing

## The cores

Both cores are Cortex-M3 (ARMv7-M, no FPU, no DSP extensions), emulated by the emulator's own code:

* **Exception model:** NVIC with priorities, BASEPRI, PRIMASK, tail-chaining, PSP / MSP, stack alignment, fault
  escalation, SysTick, SCB. Local exclusive monitor only: the RKNanoD has no global monitor (measured on a device).
* **Address maps:** each core has its own; core B sees its HIGHRAM bank aliased at 0. Bit-band is modelled for the
  peripheral window (wired, not yet confirmed on a device).
* **Cycle accounting:** per-instruction costs fitted to a table of access costs measured on a device with a MUNIX
  test image (T10, at 48 and 200 MHz):
  * a load costs 2 cycles, 1 right after another load (the two overlap) unless its address uses the first one's
    result; +1 when the next instruction uses the loaded value, +1 right after a store to the same word; one more
    cycle while its SRAM's response-cycle bit is set. A store costs 1 cycle (3 with a register offset): the write
    buffer hides its wait. POP / LDM pay the response cycle once for all their words. A read from a peripheral
    waits for the APB transfer. ISB costs 3 cycles plus the refill;
  * sequential instruction fetch is hidden by the prefetch, except that a 32-bit instruction lasts at least one word
    fetch; a taken branch costs 2 cycles plus refilling from its target (one more word for a 32-bit target across a
    word boundary);
  * exception entry, return and tail-chaining as measured (an SVC in and out: 26 cycles at 48 MHz);
  * accesses across the bridge between the two cores' clock domains (core A to HIGHRAM, core B to the system RAMs
    and peripherals) cost 8 to 15 cycles depending on both clocks, as measured;
  * a store from core A to a peripheral keeps the APB bridge busy for 2 × (core clock / pclk) cycles, and the next
    peripheral store or read waits for it (T10: back-to-back UART stores 3.62 / 15.49 cycles each at 48 / 200 MHz,
    measured 3.62 / 15.50).

  Not yet modelled: code / data contention in one SRAM bank (a loop whose data lives in the bank it runs from is
  up to a cycle per access slower on the device). Whole
  programs the device ran agree within about 5 to 30 %: core-to-core messages 6-14 % faster than on the device,
  core B's start 5 %, a drawing-heavy test page about 30 % faster.

## Interpreter and JIT

| Layer | What it does |
|---|---|
| Decoded-instruction cache | one entry per halfword of executable RAM, filled on first execution, dropped by any write that overlaps it (code overlays and core-B modules are reloaded often) |
| Chained interpreter | runs straight through decoded entries; register-only instructions skip per-instruction checks |
| JIT (x86-64, ARM64) | blocks start at branch targets reached 8 times (up to 48 instructions); register-only instructions, branches, IT blocks, BX, 32-bit data processing and long multiplies, loads / stores and PUSH / POP / LDM / STM become inline host code; blocks jump to each other directly |
| Delay-loop skipping | `subs rX, rX, #1; bne` countdown loops run in whole passes within the cycle budget (14 % of core A's and up to half of core B's instructions) |

Time stays exact in the JIT: a run of instructions is entered only if the next event cannot fall inside it. The JIT
and the interpreter give the same instruction counts and byte-identical audio output; random instruction sequences
are checked against both and against Unicorn.

## Two cores, one clock

* Each core runs in slices up to the next event. While both run, a slice is at most **250 ns** (`--quantum`); core A
  runs first in each step, then core B catches up.
* A core in WFI / WFE skips to the next event; a wake-up brings it in at the waker's time.
* Core clocks come from the CRU model, so a PLL change speeds the cores up, and a core in slow mode (4 MHz while
  waiting for a PLL) is slow in the emulator too.
* A doorbell from core B to core A ends core B's slice, so core A takes the interrupt before core B goes on, as an
  interrupt would on the chip.

Why 250 ns: the official firmware's core B sends two mailbox messages on the same channel about 190 core-B cycles
apart without waiting (confirmed in its code). With longer slices core A, running ahead, missed the first, and
playback never started. See [Findings](../validation/findings.md).

## Speed

| Run (20 s of the official firmware) | Host instructions |
|---|---|
| first interpreter | ~200 per emulated instruction |
| decoded-instruction cache | 134 G |
| JIT, all steps | 62 G (about 12-13 s of wall time) |
| JIT with IT blocks and indexed / literal loads and stores inline (x86-64) | 42 G |
| ... and BX, 32-bit data processing and long multiplies inline (x86-64) | 32 G |
| ... and IT blocks with 32-bit data processing or a last POP / LDM inline (x86-64) | 27 G |

Playback costs more per emulated second than the menus, since core B decodes while core A runs: 3 s of 24-bit
96 kHz FLAC took 21.4 G host instructions, 15.9 G with the inline IT blocks and loads / stores, 11.8 G with BX,
32-bit data processing and the long multiplies inline as well, 10.8 G with more IT blocks inline. Most of the rest is
the cost of switching between the two cores every 250 ns while both run.
