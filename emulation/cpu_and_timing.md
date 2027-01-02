# CPU and timing

## The cores

Both cores are Cortex-M3 (ARMv7-M, no FPU, no DSP extensions), emulated by the emulator's own code:

* **Exception model:** NVIC with priorities, BASEPRI, PRIMASK, tail-chaining, PSP / MSP, stack alignment, fault
  escalation, SysTick, SCB. Local exclusive monitor only: the RKNanoD has no global monitor (measured on a device).
* **Watchpoints** (since v0.4.0): the data watchpoint unit (DWT) with four comparators, and the DebugMonitor exception, see
  [below](#watchpoints-and-late-bus-faults).
* **Breakpoints** (since v0.4.0): the breakpoint unit (FPB) and the table of debug units, see [below](#breakpoint-unit).
* **Address maps:** each core has its own; core B sees its HIGHRAM bank aliased at 0. Bit-band is modelled for the
  peripheral window (wired, not yet confirmed on a device).
* **Cycle accounting:** per-instruction costs fitted to a table of access costs measured on a device with MUNIX
  test images (T10 and T22, at 48 and 200 MHz; what comes from T22 is in since v0.5.0):
  * handing the data bus over costs a cycle when an access does not directly follow another. A load costs 3 cycles
    with it, 1 right after another load (the two overlap) unless its address uses the first one's result; one more
    cycle while its SRAM's response-cycle bit is set. A store costs 1 cycle (3 with a register offset): the write
    buffer hides its wait and its hand-over, which the access right after it pays. POP / LDM pay the response cycle
    once for all their words. A read from a peripheral waits for the APB transfer. ISB costs 3 cycles plus the
    refill;
  * a load that updates its base register does not overlap the load before or after it (Cortex-M3 TRM; the load after
    it is inferred);
  * a load or store whose address was computed by the instruction right before it waits one cycle, on both cores (MUNIX T22, T38);
  * a NOP right after a load that overlaps no other costs nothing; after a store it costs its cycle;
  * long multiplies cost 3 cycles, plus one for each operand that does not fit 16 bits (SMULL, UMULL) or two (SMLAL,
    UMLAL). Measured for the signed ones;
  * SDIV and UDIV cost 5 cycles, plus one for every 4 bits the dividend is longer than the divisor, so 12 at most.
    Dividing by 0 costs 2, and so does a dividend shorter than the divisor (the latter is inferred);
  * instructions come through a prefetch of three words that fetches one word per cycle, or per two while the RAM's
    response-cycle bit is set. A taken branch costs 2 cycles plus its target's fetch, which waits for the one in
    progress; a not-taken one has fetched its target for nothing. Data in the RAM bank the code runs from takes
    turns with the fetch. Since v0.3.0, a load there that does not directly follow another data
    access also waits for the access the idle bank is making (1 cycle, 2 with the response-cycle bit; measured, that it
    is a fetch is inferred). Loads that each need the last one's result take 4.12 / 5.90 cycles at 48 / 200 MHz on the player. Per taken branch at 200 MHz: 4.00 to 6.00 cycles, measured 3.99 to 5.98;
  * since v0.6.0, two rules for loads and stores next to fetches. **A load from another bank** takes the fetch side one cycle while the response-cycle bit is set (at 200 MHz); a row
    of overlapping loads does so once at its start and once at its end. **In the bank the code runs from**, the bank idles 2 cycles before a row of loads and 1 after it, and 1 after each store. So a loop with one
    such row takes its memory accesses, 1 or 2 cycles each, plus 3. Both were fitted to short loops (MUNIX T44 and T46). T44's JPEG block and
    T46's FLAC frame weren't used for the fit:

    | MUNIX T44 and T46, cycles | AP30, 48 / 200 MHz | v0.5.0 | v0.6.0 |
    |---|---|---|---|
    | two loads, two additions (all 32-bit) | 6.00 / 10.00 | 6.00 / 8.00 | 6.00 / 10.00 |
    | a load of the PC's next literal | 2.62 / 5.00 | 2.63 / 4.75 | 2.63 / 5.00 |
    | idle loop, its counter in the code's bank | 15.11 / 22.06 | 14.10 / 19.05 | 15.11 / 22.06 |
    | idle loop, its counter elsewhere | 10.08 / 16.04 | 11.08 / 16.04 | 11.08 / 17.05 |
    | a store in the code's bank, a branch (T46) | 5.50 / 7.25 | 5.00 / 6.00 | 5.00 / 6.00 |
    | JPEG transform of one block | 5 671 / 8 027 | 5 698 / 7 568 | 5 667 / 7 905 |
    | one FLAC frame (T46) | 306 200 / 398 000 | 306 300 / 387 900 | 306 100 / 391 100 |

  * since v0.6.0, jumps and returns, each measured alone on a player (MUNIX T49). Cycles for one copy, in a row of eight:

    | Cycles | AP30, 48 / 200 MHz | before | v0.6.0 |
    |---|---|---|---|
    | CMP and a 32-bit branch, not taken | 2.50 / 3.00 | 2.00 / 3.00 | 2.50 / 3.00 |
    | CMP and three of them | 6.50 / 7.00 | 4.00 / 7.00 | 6.50 / 7.00 |
    | TBB or TBH, the table in the code | 8.50 / 11.00 | 3.50 / 7.00 | 8.50 / 11.00 |
    | ADDS and LDR PC, the table in the code's bank | 9.13 / 11.25 | 6.12 / 8.25 | 9.13 / 11.12 |
    | BL, PUSH of 2, POP of 2 with the PC | 13.00 / 17.01 | 12.00 / 16.00 | 13.00 / 17.00 |
    | BL, PUSH of 2, POP of 2 with LR, BX LR | 13.00 / 17.01 | 12.00 / 16.00 | 13.00 / 16.00 |
    | PUSH and POP of 2, the stack in the code's bank | 10.13 / 12.13 | 9.00 / 9.13 | 10.00 / 11.75 |

    At 200 MHz a 32-bit branch that isn't taken fetches its target for nothing only if the bank is idle by then; that was fitted to T49's step of a virtual machine.
    A table outside the code's bank is taken to cost one cycle less, as for LDR PC; that is inferred. Not used for the fit: a game's logic in MUNIX's app virtual machine (T47) takes 97 % of the
    player's time at 50 MHz and 96 % at 200 MHz (before these rules 87 % and 91 %), the same logic as native code 99 % and 100 %;
  * exception entry, return and tail-chaining as measured (at 48 MHz an SVC in and out takes 26 cycles, an interrupt 23);
  * accesses across the bridge between the two cores' clock domains (core A to HIGHRAM, core B to the system RAMs
    and peripherals) cost 8 to 15 cycles depending on both clocks, as measured. Since v0.6.0, core B's loads from the peripherals on the slow bus (APB) end on a tick of that bus,
    so a loop around one takes whole ticks: 14 to 24 cycles of core B at four clock settings, as on the player (MUNIX T45). A single load by core B from the system
    RAMs costs 1 or 2 more than one in a row of loads;
  * a store from core A to a peripheral keeps the APB bridge busy for 2 × (core clock / pclk) cycles, and the next
    peripheral store or read waits for it (T10: back-to-back UART stores 3.62 / 15.49 cycles each at 48 / 200 MHz,
    measured 3.62 / 15.50).

  * since v0.6.0, a store by core B to the RAM its code runs from costs a cycle more than core A's (MUNIX T45, the same at four clock settings; core A's measurements don't show it).

  Still off: when both cores load from the slow bus at once, core B waits up to 80 ns longer on the player at three of T45's four settings, and not at all here. One of T45's
  loops, with a load from a timer and two stores, takes 440 ns on the player at 100 / 50 MHz and 400 ns here, and we can't explain it. In the bank the code runs from: a store right before a branch is up to 2 cycles too quick at 200 MHz, a load and a store in turn are off by up to half a cycle. Idle loops with a
  literal and a counter elsewhere take a cycle too long. An interrupt whose store is followed by DSB and ISB takes 2.5 to 4 cycles less on
  the device. Whole programs, run again with v0.6.0 in the very images the device ran: six of seven JPEG covers take up to 1 % longer than on
  the device, the smallest 3 % (MUNIX T16); core-to-core messages from 7 % shorter to 2 % longer (M2); core B starts 8 % faster and restarts 6 % slower (M3); a
  drawing-heavy test page leaves as much CPU time over as on the device. Measured in December 2026, not repeated since: audio decoding by a third-party firmware, compared with its
  log from a player: 24-bit 48 kHz FLAC about 3 % faster than on the device, MP3, 16-bit and 96 kHz FLAC 8-9 %.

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
* Since v0.6.0: **a store right after the APB divider changed (CRU_CLKSEL1 bits 9:8) can be lost**, as on an AP30 (MUNIX T39). In the I2C controllers it always was when it came at once, and never
  when it came 1 µs later. In the other blocks tested only the first store was lost, if the system clock had gone from the PLL to the crystal just before and no DSB came between. The emulator
  loses the same stores and says so (`store-after-divider`). Wait 2 µs after changing the divider. `--set clock.apb_settle=0` turns it off. T39 went from a divider of 8 to 2.
  **From 8 to 1** (MUNIX T45) only the next store is lost: in the GRF always, in the other blocks only if the clock had gone to the crystal just before. A DSB saves the I2C controllers'
  store, not the others. From 2 to 1 at 24 MHz nothing is lost. Coming from the PLL with a divider of 2 or 4 isn't measured: nothing is lost there in the emulator, so wait on
  a player all the same.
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
| ... with the instruction fetch unit modelled (x86-64) | 45 G |
| ... and a run timed in one step with the instruction that ends it, literals read directly, unread flags not stored, blocks linked (x86-64) | 29 G (about 5.5 s of wall time) |

Playback costs more per emulated second than the menus, since core B decodes while core A runs: 3 s of 24-bit
96 kHz FLAC took 21.4 G host instructions, 15.9 G with the inline IT blocks and loads / stores, 11.8 G with BX,
32-bit data processing and the long multiplies inline as well, 10.8 G with more IT blocks inline. Most of the rest is
the cost of switching between the two cores every 250 ns while both run. With the instruction fetch unit modelled and
blocks that finish their own time slices, 10 s take 31.4 G, about 7 s of wall time on a 2017 laptop.

## What a reset keeps

In the emulator since v0.4.0. When firmware restarts the player itself, the chip isn't as new: many settings of the previous run are still there,
and the boot loader only sets what it needs. Firmware that expects a register's reset value then works after power-on and fails after its own restart.

| Kept over the reset | Power-on, `power_cut` | `reset` in a script | Watchdog, CRU global soft reset | SYSRESETREQ |
|---|---|---|---|---|
| RAM | no | yes | yes | yes |
| Clocks, gates, block resets (CRU) | no | no | no | yes (concluded from the behaviour in MUNIX M13a) |
| Pin functions, pulls, system settings (GRF) | no | no | yes (measured, MUNIX T40) | yes (measured, MUNIX T39, T40) |
| GPIO levels and directions | no | no | yes (GPIO2 measured, MUNIX T40) | yes (GPIO2 measured, MUNIX T40) |
| TIMER0 / 1 | no | no | no | yes, they go on counting (TIMER1: measured, MUNIX T39, T40; TIMER0: assumed the same) |
| Watchdog | no | no | no | yes, it goes on counting (measured, MUNIX T40) |
| All other blocks | no | no | no | yes (measured in eight of them, MUNIX T39) |
| Core B and the DMA run on | no | no | no | yes (measured, MUNIX T39) |

Since v0.6.0: the watchdog's reset keeps the GRF and the GPIOs (it kept neither), a watchdog that was on survives a SYSRESETREQ (it was stopped), and so do the
other blocks, core B and the DMA (they were reset). Stop core B and the DMA before a restart: they go on writing to memory that the next start uses.

**Three traps before a restart into the boot loader's USB mode:**

* **GRF_UOC_CON2 bit 3 must be 1.** The manual gives 0 as its reset value, but a player has 1 there after a power cut, and with 0 the USB controller runs as a
  host: no computer sees the player. The loader doesn't set the bit: unless the firmware sets it again, only a power cut brings it back. Setting the register to the manual's value before a restart makes the
  loader's USB dead.
* **The PHY must not stay suspended.** A driver that switches its USB off may suspend the PHY through the same registers (GRF_UOC_CON1 bit 0, GRF_USBPHY_CON6 bit 2). Every reset but
  a power cut keeps that too, and the loader probably starts unseen (MUNIX T40; inferred from one try).
* **Reset the watchdog first** (CRU_SOFTRST1 bit 15 on and off). Else it goes on counting, and the loader vanishes from USB after a few seconds and starts again. In the emulator
  it stays about 0.7 s longer than on a player before that happens; the reason isn't known.

On every boot the loader sets the PLL to 48 MHz, UART1's clock and TX pin, the SAR-ADC's clock and reference, the internal flash's pins and the pin that
holds the power on. The log names what a reset left. `--warm-reset clean` resets everything, `--warm-reset no-gpio` everything kept above but the GPIOs: if
firmware restarts properly only with one of these, it relies on values that the AP30 doesn't reset. To try a restart at any moment, put `reset firmware`
into an [input script](../guide/headless.md).

UART1 is as the loader leaves it, too: 115,200 baud, 8N1, FIFOs on, and for the first 1.7 ms still sending the end of the loader's last line (on an AP30
1.3 to 2.9 ms; since v0.4.0). Firmware that changes the baud rate or the pins at once garbles that line, and what it writes waits behind it.
The log shows only what your firmware sends. `--set loader.uart_tail=0` starts with UART1 as after a reset.

The emulated loader takes no time, where the AP30's takes about 1.5 s, so a timer that goes on has counted less here.

## Watchpoints and late bus faults

In the emulator since v0.4.0. A store through a null pointer goes to the boot ROM, and the chip ignores it. The cores have no
memory protection unit, but they do have the Cortex-M3's data watchpoints: firmware can watch the ROM's 16 KiB and
get an exception for each store. The unit is off after a start, so firmware that doesn't switch it on (the official one)
notices nothing.

| | On the device (core A, MUNIX T32) | In the emulator |
|---|---|---|
| Unit | DWT_CTRL 0x4F000000: four comparators, no trace, trigger outputs or counters; ranges up to 2^15 bytes | the same; core B is taken to have the same unit |
| What is caught | stores of every size, loads, with and without privilege, also with BASEPRI set | the same, and instruction addresses, as the ARMv7-M manual describes them |
| When | 1 instruction behind the access; 3 behind a store that goes through the write buffer | the same: 2 cycles behind a buffered store (`--dwt-delay`) |
| With PRIMASK set | the event is lost; only the comparator's MATCHED bit tells | the same |
| Cost | none | none; a watched range in RAM that is in heavy use makes the emulator itself slower |
| After a reset | off; the address is kept | the same |

DMA and the other core's accesses aren't watched. Not modelled: comparing data values (not known whether the chip has it;
the bit reads as 0), and single steps by a monitor. A register access with DEMCR.TRCENA off, or a setting the manual
calls unpredictable, gives a hardware warning.

A buffered store to an address that doesn't exist ends in a bus fault some instructions later: 6 `adds` on the device, but
already the next instruction if that is a divide, so the delay is one of cycles. The emulator takes 5 (`--late-bus-faults`).
The fault is imprecise (CFSR 0x400, as measured in MUNIX T34): BFAR isn't valid and the return address isn't the store's. To find the place, use
`--late-bus-faults off`, or set ACTLR.DISDEFWBUF in the firmware.

An event that comes while another exception is being entered goes first (the manual's late arrival). The emulator does this for
these two events only, not yet for interrupts.

### Breakpoint unit

In the emulator since v0.4.0. Core A's ROM table at 0xE00FF000 lists the system control space, the watchpoint unit and the
breakpoint unit (FPB, 0xE0002000) as present, and the three trace units (ITM, TPIU, ETM) as absent (measured, MUNIX T34). Core B
is taken to have the same.

* **Comparators:** six for instructions and two for literals (FP_CTRL reads 0x260). This is inferred, not measured: it is what a Cortex-M3
  with four watchpoint comparators has. An ARM erratum for this core version says that FP_CTRL can name more than there are, so
  on the device write FP_COMP2 and read it back.
* **Breakpoints:** with the DebugMonitor exception on, it comes before the instruction, with DFSR.BKPT set. Without it, the instruction
  is executed and a hardware warning says so; what the AP30 does then isn't known.
* **Remapping:** the unit can only remap to addresses from 0x20000000 on, where the AP30 has no memory, so it can't patch the
  boot ROM. The emulator keeps the setting and gives a warning.

### Finding a null pointer

* **Any firmware:** the log names each store to the boot ROM with its address in the code. `--rom-write stop` ends the run there.
* **Firmware with its own watch:** it works as on the player. The log also says `watchpoint 0: store at 0x00000000 by pc ...`.
* **How would it behave without the unit?** `--dwt off`.
