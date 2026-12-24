# Roadmap

Planned, roughly in order. Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| Core-B start-up timing | MUNIX T10's split: core B's set-up as measured at 48 and 100 MHz (45 and 21.5 µs), 15.5 µs emulated against 17.5 µs at 200 MHz |
| Per-instruction cycle costs | the rest of the cost of data in the bank the code runs from (MUNIX T10 B3, H7); interrupt entry and return at 48 MHz (T10 C2, D) |
| DMA timing | a copy's slow-down while a core loads the same RAM or an audio stream runs (MUNIX M3B) |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB packet timing | where the device's time per packet goes (MUNIX M13A): the FIFO writes, the interrupt or the PC's next try |
| Sound in USB audio mode | the USB audio chip's own firmware, which nothing here can run; its descriptors and output path are not documented well enough for a stand-in |
| Bluetooth | the module's UART protocol |

Not planned: emulating the vendor boot loader (the emulator performs its hand-off directly).
