# Roadmap

What is planned after v0.3.0. No dates: work on the emulator pauses at times while hardware tests and firmware go first.
What each release brought is in the [changelog](https://github.com/ensui-dev/ap30emu/blob/main/CHANGELOG.md).

## Features

Roughly in order; none of these is in the emulator yet.

| Item | What it is for |
|---|---|
| Storage timing as on the player by default | Writes to the internal flash and the microSD card take as long as on an AP30, with the rare long ones. Today only on request, and for the internal flash only ([`--internal-write-busy`](../emulation/storage.md#writes-and-power-cuts)). Some values need measurements on a player first |
| Every timing adjustable | One list of all timings with where each value comes from; change one, a group, or pick a preset such as a slow card, also in the middle of a run. A run that isn't on the player's timing says so |
| Debugging with GDB | Breakpoints and watchpoints on both cores, function names in the log |
| Scripts that wait and judge | Wait for a text, a picture or a still screen instead of a fixed time; a pass or fail result for CI; record a session in the window and play it back exactly |
| Is it my computer or my firmware? | A flag and a window panel that show when the computer is too slow for real time, and a separate report of how well each timing a run used is known |
| Anything that fits the hardware | Load an ELF file directly, a UART console, a clear message for hardware that isn't modelled; on request, hardware the AP30 doesn't have (such as more RAM), marked as not accurate |
| Stress tests | More faults (storage, power, USB, buttons), and a search for the point where a firmware breaks |
| Later | Memory use and lost mailbox messages in a report, signal traces, a control port for other programs, a clickable player, starting without a command line |

## Accuracy

Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| Watchpoints | done after v0.3.0 for core A as measured (MUNIX T32), with late bus faults; still to measure: core B, comparing data values, a load or a barrier behind the store, other clocks |
| Late arrival | an interrupt that comes while another exception is entered goes first on a Cortex-M3; the emulator does this only for watchpoints and late bus faults |
| Core-B start-up timing | MUNIX T10's split: core B's set-up as measured at 48 and 100 MHz (45 and 21.5 µs), 15.5 µs emulated against 17.5 µs at 200 MHz |
| Per-instruction cycle costs | the rest of the cost of data in the bank the code runs from (MUNIX T10 B3, H7); interrupt entry and return at 48 MHz (T10 C2, D) |
| DMA timing | the smaller part of a copy's slow-down by core B, from its data accesses (MUNIX M3B; the larger part, from its code, is in since v0.3.0) |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB packet timing | where the device's time per packet goes (MUNIX M13A): the FIFO writes, the interrupt or the PC's next try |
| USB audio with a real computer | the USB audio chip's descriptors, read from a player, and isochronous transfers over USB/IP |
| Bluetooth timing | a recording of the module's UART on a player |

Not planned: emulating the vendor boot loader (the emulator performs its hand-off directly).
