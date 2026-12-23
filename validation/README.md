# Validation

An emulator is only useful if its results can be trusted. ap30emu is checked at three levels:

| Level | Checked against | Suite |
|---|---|---|
| Instructions | hand-written expected states; Unicorn on random instructions and sequences (developer test) | `make test` |
| Hardware behaviour | MUNIX test images, each built to measure one thing on a real AP30, and the recorded device results | `make check` ([MUNIX checks](munix.md)) |
| The whole system | the official firmware: boot, settings, playback of every format, gapless | `make check-official` ([Official firmware](official_firmware.md)) |

Exactness is checked as well as correctness: the interpreter and the JIT must give the same instruction counts and
byte-identical audio output on the same run.

## What the device comparisons say

| Quantity | Emulated | Device |
|---|---|---|
| M4 frame times (eight cases) | within 0.1 % | measured |
| Panel refresh | 16.69 ms | 16.69 ms (beat zero) |
| Tear drift at a 16.66 ms update period | 0.17 screen widths/s | 0.19 |
| SD DMA read by command size, 8 / 32 / 128 / 256 sectors (MUNIX T11, KiB/s): internal | 8 000 / 16 004 / 18 581 / 19 526 | 8 000 / 16 000 / 18 287 / 19 350 |
| The same, microSD | 4 001 / 10 668 / 17 459 / 19 531 | 4 007 / 11 173 / 17 262 / 19 722 |
| 176.4 kHz output (stock PLL setting) | 177 606 Hz | 177 606 Hz |
| CS43198 audio stop phase (soft ramp + power-down) | 84 ms | 81 ms |
| M2 inter-processor timings | IPC 680, notify 364, timer lateness 422 ticks | 726, 396, 489-500 ticks (6-14 % shorter; code / data contention in one SRAM bank not modelled yet) |
| M3 core-B start-up (the device-tested image) | READY 34.5 µs, echo 40.0 µs, restart 285 µs | 36.2 µs, 42.2 µs, 295 µs |
| Back-to-back peripheral stores, cycles each at 48 / 200 MHz (MUNIX T10) | 3.62 / 15.49 | 3.62 / 15.50 |
| DMA copy of 4 KiB, SYSRAM0 to HIGHRAM1 and back (MUNIX M3B) | 215-231 µs | 225 / 226 µs |
| SD PIO read, microSD (MUNIX M6B) | 10 934 KiB/s | 8 523 KiB/s (open) |

Open differences are listed as such; none affects the official firmware's behaviour as far as the checks see.

## Findings

Running firmware in the emulator has turned up behaviour of the hardware and the firmware, all marked
*inferred from emulation* until a device confirms it: see [Findings](findings.md).
