# Roadmap

Planned, roughly in order. Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| Core-B start-up timing | MUNIX T10's split: core B's set-up 32 µs emulated against 45 µs measured at 48 MHz (its bss lies in the bank it runs from: the contention above) |
| Per-instruction cycle costs | code / data contention in one SRAM bank (MUNIX T10 B3, H7) |
| DMA timing | a copy's slow-down while a core loads the same RAM or an audio stream runs (MUNIX M3B) |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB audio | the hand-over to the separate USB-audio chip |
| Bluetooth | the module's UART protocol |

Not planned: emulating the vendor boot loader (the emulator performs its hand-off directly).
