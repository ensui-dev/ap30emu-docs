# Roadmap

Planned, roughly in order. Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| Core-B start-up timing | MUNIX M3: READY 32.8 µs emulated against 36.2 µs measured; MUNIX T10's second run splits it into reset release, core B's set-up and core A's wake-up |
| Per-instruction cycle costs | load / store pipelining and barrier costs, to be fitted to MUNIX T10's second device run |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB audio | the hand-over to the separate USB-audio chip |
| Bluetooth | the module's UART protocol |

Not planned: emulating the vendor boot loader (the emulator performs its hand-off directly).
