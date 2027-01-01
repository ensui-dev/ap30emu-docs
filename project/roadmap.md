# Roadmap

What is planned after v0.4.0. No dates: work on the emulator pauses at times while hardware tests and firmware go first.
What each release brought is in the [changelog](https://github.com/ensui-dev/ap30emu/blob/main/CHANGELOG.md).

## Features

Roughly in order. Where a part is in the emulator already, the table says so.

| Item | What it is for |
|---|---|
| The boot loader's own code | Today the emulator does the boot loader's work itself and starts the firmware at once. It is to run a loader's real code from the emulated flash instead, as the player does: from a dump of your own player, or a loader you wrote. No loader comes with the emulator; without one it starts as today |
| Storage timing as on the player by default | Write times are in since v0.4.0 ([measured values](../emulation/storage.md#write-times)). Still to measure on a player: how often long pauses come, large writes to the internal flash, and how fast a card reads what was just written |
| Every timing adjustable | The table, groups, presets and changes during a run are in since v0.4.0 ([Timings](../guide/timing.md)). Still to come: the timings of memory, DMA, display bus and USB packets, and slow changes over a time |
| Scripts that judge | Waiting, pass or fail by texts, pictures and figures, and recording a session are in since v0.4.0 ([Wait instead of a time](../guide/headless.md#wait-instead-of-a-time)). Still to come: a list of test cases with one report |
| Is it my computer or my firmware? | The panel and `--host-report` are in since v0.4.0 ([Is it my computer?](../guide/running.md#is-it-my-computer)). A [report of the timings](../guide/timing.md#which-of-them-did-my-run-depend-on) a run really used is in too. Still to come: comparing a run with times measured on a player |
| Anything that fits the hardware | Load an ELF file directly, a UART console, a clear message for hardware that isn't modelled; on request, hardware the AP30 doesn't have (such as more RAM), marked as not accurate |
| Stress tests | The search for the point where a firmware breaks is in since v0.4.0 ([Is it my code or the player?](../guide/experiments.md)). [Faults for driver tests](../guide/headless.md#faults-for-driver-tests) are in too: lost interrupts, stuck DMA, a silent I2C chip. Storage faults too: unreadable sectors, lost writes, a read-only card. Random key presses too. Still to come: more faults (power, USB, damaged file systems) |
| In the MUNIX desktop application | The player in the window of MUNIX's planned desktop application, next to the tools that build and install firmware |
| On phones | The emulator as an Android and iOS app. Speed is the open question, most of all on an iPhone: apps from Apple's store are not expected to be allowed the emulator's fast mode |
| Later | Memory use and lost mailbox messages in a report, signal traces, a control port for other programs, a clickable player, starting without a command line |

## Accuracy

Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| Watchpoints | done in v0.4.0 for core A as measured (MUNIX T32), with late bus faults; still to measure: core B, comparing data values, a load or a barrier behind the store, other clocks |
| Late arrival | an interrupt that comes while another exception is entered goes first on a Cortex-M3; the emulator does this only for watchpoints and late bus faults |
| Core-B start-up timing | MUNIX T10's split: core B's set-up as measured at 48 and 100 MHz (45 and 21.5 µs), 15.5 µs emulated against 17.5 µs at 200 MHz |
| Per-instruction cycle costs | the rest of the cost of data in the bank the code runs from (MUNIX T10 B3, H7); interrupt entry and return at 48 MHz (T10 C2, D) |
| DMA timing | the smaller part of a copy's slow-down by core B, from its data accesses (MUNIX M3B; the larger part, from its code, is in since v0.3.0) |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB packet timing | where the device's time per packet goes (MUNIX M13A): the FIFO writes, the interrupt or the PC's next try |
| USB audio with a real computer | the USB audio chip's descriptors, read from a player, and isochronous transfers over USB/IP |
| Bluetooth timing | a recording of the module's UART on a player |
