# Roadmap

Planned, roughly in order. Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| Core-B start-up timing | MUNIX T10's split: core B's set-up as measured at 48 and 100 MHz (45 and 21.5 µs), 15.5 µs emulated against 17.5 µs at 200 MHz |
| Per-instruction cycle costs | the rest of the cost of data in the bank the code runs from (MUNIX T10 B3, H7); interrupt entry and return at 48 MHz (T10 C2, D) |
| DMA timing | the smaller part of a copy's slow-down by core B, from its data accesses (MUNIX M3B; the larger part, from its code, is in after v0.2.0) |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB packet timing | where the device's time per packet goes (MUNIX M13A): the FIFO writes, the interrupt or the PC's next try |
| USB audio with a real computer | the USB audio chip's descriptors, read from a player, and isochronous transfers over USB/IP |
| Bluetooth timing | a recording of the module's UART on a player |

Not planned: emulating the vendor boot loader (the emulator performs its hand-off directly).
