# Roadmap

Planned, roughly in order. Hardware facts the specifications don't cover are measured with a MUNIX test image first.

| Item | Needs |
|---|---|
| HIFIACC's APE filter | a behaviour description of the filter (high-compression APE files) |
| I2S0 receive rate | the ADC rate measured with MUNIX M7C on a device; the TRM's worked example and its register pages disagree on one divider |
| Core-B start-up timing | calibration against MUNIX M3 (READY 13 µs emulated against 36 µs measured) |
| Per-instruction cycle costs | calibration against MUNIX M2 (8-20 % optimistic) |
| microSD PIO rate | an explanation for the card's slower PIO reads on the device |
| USB | device mode (mass storage), then the USB-audio hand-over |
| Bluetooth | the module's UART protocol |
| Other hosts | a JIT for arm64 (the interpreter already runs everywhere) |

Not planned: emulating the vendor boot loader (the emulator performs its hand-off directly).
