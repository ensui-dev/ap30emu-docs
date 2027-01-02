# Validation

An emulator is only useful if its results can be trusted. ap30emu is checked at three levels:

| Level | Checked against | Suite |
|---|---|---|
| Instructions | hand-written expected states; Unicorn on random instructions and sequences (developer test) | `make test` |
| Hardware behaviour | MUNIX test images, each built to measure one thing on a real AP30, and the recorded device results | `make check` ([MUNIX checks](munix.md)) |
| The whole system | the official firmware: boot, settings, playback of every format, gapless | `make check-official` ([Official firmware](official_firmware.md)) |

Exactness is checked as well as correctness: the interpreter and the JIT must give the same instruction counts and
byte-identical audio output on the same run.

For an overall estimate by area, and the known gaps, see [How accurate is it?](accuracy.md)

## What the device comparisons say

| Quantity | Emulated | Device |
|---|---|---|
| M4 frame times (eight cases) | within 0.1 % | measured |
| M4D frames sent by DMA at 1/1/1, 48 / 200 MHz (nine cases in all, each within 2 µs) | 19 279 / 4 650 µs | 19 281 / 4 650 µs |
| Panel refresh | 16.69 ms | 16.69 ms (beat zero) |
| Tear drift at a 16.66 ms update period | 0.17 screen widths/s | 0.19 |
| SD DMA read by command size, 8 / 32 / 128 / 256 sectors (MUNIX T11, KiB/s): internal | 8 000 / 16 189 / 18 553 / 19 367 | 8 000 / 16 000 / 18 287 / 19 350 |
| The same, microSD | 4 101 / 10 669 / 17 427 / 19 693 | 4 007 / 11 173 / 17 262 / 19 722 |
| Loading a 1.6 KiB app from the microSD at 200 MHz (MUNIX M10B) | read 882 µs, placed 3.8 ms | 672-883 µs, 3.8-4.0 ms |
| One pass of the memory integrity monitor, 113 KiB (MUNIX M11B) | 604 ms | 606 ms |
| 176.4 kHz output (stock PLL setting) | 177 606 Hz | 177 606 Hz |
| CS43198 audio stop phase (soft ramp + power-down) | 84 ms | 81 ms |
| M2 inter-processor timings | IPC 741, notify 396, timer lateness 467 ticks | 726, 396, 489-500 ticks (from 2 % longer to 7 % shorter) |
| M3 core-B start-up (the device-tested image) | READY 33.4 µs, echo 42.4 µs, restart 313 µs | 36.2 µs, 42.2 µs, 295 µs |
| JPEG cover decoding at 200 MHz, seven covers (MUNIX T16) | 99 / 217 / 527 / 155 / 124 / 289 / 322 ms | 96 / 215 / 526 / 154 / 123 / 287 / 321 ms (under 1 % longer, the smallest 3 %) |
| Taken branches at 200 MHz, four forms, cycles each (MUNIX T10) | 4.00 / 4.24 / 4.00 / 6.00 | 3.99 / 4.25 / 4.01 / 5.98 |
| Back-to-back peripheral stores, cycles each at 48 / 200 MHz (MUNIX T10) | 3.62 / 15.49 | 3.62 / 15.50 |
| One step in the official firmware's Snake (V1.8.3, level 0, mean of 28 / 50 steps) | 259.3 ms | 258.8 ms (from a film) |
| DMA copy of 4 KiB, SYSRAM0 to HIGHRAM1 and back (MUNIX M3B) | 215-231 µs | 225 / 226 µs |
| The same while 192 kHz audio plays, SYSRAM0 to PMU-SRAM and back: two AHB masters / one (MUNIX M3B) | 46 / 67-72 µs | 47-49 / 63-67 µs |
| The same within SYSRAM0 | 67-83 µs | 66-92 µs |
| Display service: a full frame by DMA, the longest, and the rounds a second left for an idle loop (MUNIX T13) | 3 812 µs, 4 685 µs, 16.37 M | 3 817-3 837 µs, 4 685 µs, 16.33-16.39 M |
| Direct drawing, the rounds left (MUNIX T13) | 10.41 M | 10.40-10.44 M |
| SD PIO read, microSD (MUNIX M6B) | 10 800 KiB/s | 8 523 KiB/s (open) |
| USB disk, one 512-byte packet per transfer (MUNIX M13A) | 32 µs a packet | about 105-130 µs (4.1 MB/s in all; open) |

Open differences are listed as such; none affects the official firmware's behaviour as far as the checks see.

## Findings

Running firmware in the emulator has turned up behaviour of the hardware and the firmware, all marked
*inferred from emulation* until a device confirms it: see [Findings](findings.md).
