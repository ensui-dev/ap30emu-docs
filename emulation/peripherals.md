# Peripherals

What each block does in the emulator. "TRM" = RKNanoD technical reference manual; "measured" = on an AP30, mostly
through MUNIX test images.

The software resets and clock gates of the blocks, and the DMA timing given here, are in the emulator since v0.3.0.

| Block | Modelled | Not modelled |
|---|---|---|
| Boot loader | its hand-off: image checks (magic, header copy), section load, FW1 / FW2 choice and the slot marker; or, since v0.5.0, [the real loader's code](../guide/boot_loader.md) | without the real loader: its USB mode and its time |
| Boot ROM | 16 KiB at address 0 for core A (core B sees HIGHRAM0 there). A store to it does nothing, a read past its end is a bus fault (measured, MUNIX T31). The log names such a store, often one through a null pointer; `--rom-write fault` makes it a bus fault instead, `--rom-write stop` ends the run (since v0.4.0). Firmware can watch for it itself: [Watchpoints](cpu_and_timing.md#watchpoints-and-late-bus-faults). Up to v0.2.0 it always was one | its contents and code |
| CRU | PLLs (integer and fractional), lock time (measured: 328 reference cycles), slow mode, every divider the firmware uses; the software reset of each block: registers back to their reset values, whatever it was doing stops, stores are lost while it is held (the log says so once); the clock gate of each block: an access without the bus clock gives a hardware warning and a store is lost, timers, watchdog and DMA stand still, the ADC does not convert, audio and card clocks stop | the gates of whole bus branches, of the RAM banks in PD_LOGIC and of core A; the display controller, USB and accelerators stopping halfway; the resets of SRAM, boot ROM, bus matrix and core A |
| GRF / PMU | SRAM response cycles, I2S0 routing, core status, PD_HIGH (core B's power domain): HIGHRAM lost across a power-down, with it down core A reads 0 there and from the mailbox, and stores are lost (measured); after v0.5.0 the USB registers start as on a player after a power cut, which isn't always the manual's reset value (measured, MUNIX T40) | |
| TIMER, WDT, SysTick | as the TRM; after v0.5.0 a timer started with a count of 0 never ends (measured, MUNIX T43); watchdog reset, also out of a [hung bus access](hardware_warnings.md#a-hung-bus-and-the-watchdog) | |
| GPIO | levels, directions, the AP30's lines (power hold, audio power and mute, jack detect, card detect) | interrupts other than those the firmware uses |
| SAR-ADC | the key ladder on channel 1, battery voltage | |
| Serial flash controller (SFC) | commands, both FIFOs, its clock and its interrupt; no flash is connected, as on the AP30, so reads give ones (assumed) | DMA, continuous reads |
| Charger and USB power | the charger's status pin GPIO2_3: 0 while charging, 1 without the cable (measured, MUNIX M5) or after `charger done` in an input script; USB status bits 0xE with the cable in (measured); after v0.5.0 they stay for 36 ms once it is pulled (`usb.vbus_fall`; measured, one pull, MUNIX M13a), and the USB controller raises neither a suspend nor a session-end interrupt (same pull; `usb.pull_suspend` adds both) | the battery voltage follows the charging only with `--battery-model` (after v0.5.0), whose figures aren't measured; on the AP30 the status bits change one after the other within about 1 ms |
| PWM | backlight; duty is the off time, minimum on-pulse (measured) | |
| UART | both directions (since v0.3.0): characters at the real rate from the clock tree, 32-byte FIFOs, trigger levels, character timeout, overrun, interrupts; output also goes to the log | DMA, flow control, parity and framing errors |
| DMAC1 / DMAC2 | DesignWare: linked lists, widths, all four transfer types, hardware handshake (I2S1, SD/MMC, VOP), interrupts; channels take turns on the bus by priority (reset priority = channel number, a tie to the lower number), and copies across the clock-domain bridge pay its crossing cost (a 4 KiB copy between SYSRAM0 and HIGHRAM1: 215-231 µs, measured 225 / 226 µs); a word takes 2 cycles, or 3 when the read and the write share an AHB master or a RAM (measured, MUNIX M3B); a memory copy is held up while core B runs code from one of its two RAMs (since v0.3.0; 4 KiB with HIGHRAM0: 277-316 µs, measured 270-309 µs) | the smaller slow-down from core B's data accesses (MUNIX M3B: about 20 µs more for a 4 KiB copy with HIGHRAM1); what a copy costs core B |
| Mailbox | 4 channels each way, doorbell on the data write, IRQ 9 + channel; no status bit while core B is held or its clock gated (measured) | |
| VOP | i8080 bus to the panel with the device's byte timing, FIFO, split modes | see [Display](display.md) |
| SD/MMC hosts | DesignWare MSHC: registers, FIFO, PIO and DMA, card clock from the CRU | see [Storage](storage.md) |
| I2C0 / I2C1 | Rockchip layout; after a NAK no further phase until the block reset (measured). After v0.5.0 the DAC's registers take an AP30's time, about 164 µs for a write and 205 for a read (measured, MUNIX T22: 164 and 204): START, bytes, STOP and the second START of a read each have their own time (fitted to MUNIX T43 at 375 and 100 kHz, within about 1 µs), at 375 kHz each bit takes longer than the divider says (`--set i2c.scl_rise=TIME`; probably the clock line's slow rise), and a read without a register address sends the chip's address once, where the manual's text means twice (inferred from the time). The receive-only mode (2) sends no address at all (measured, MUNIX T43) | |
| I2S1 | audio out: 32-word FIFO at the rate from the clock tree, DMA handshake, FIFO interrupts (TX empty at the threshold, underrun; interrupt 32), underrun accounting | see [Audio](audio.md) |
| I2S0 | receive from the ACODEC ADC (a stand-in signal, nothing measured) | receive DMA, interrupts |
| ACODEC | the audio PLL (with the measured error of the stock 176.4 kHz setting), ADC side registers | the ACODEC's own DAC and headphone output (the AP30 uses the CS43198) |
| Core-B accelerators | IMDCT36 and SYNTH (MP3), HIFIACC's FLAC, ALAC and APE filters, exact integer maths; its FLAC and ALAC filters take a core-B clock per coefficient and sample (fitted to one AP30 with FLAC; ALAC assumed the same), APE takes no time yet | HIFIACC's FFT and MAC functions (pass-through with a warning) |
| USB OTG | device mode, slave (CPU moves the data): registers as read on the device, transfer counters 11 / 4 bits wide (2047 bytes, 15 packets per transfer), shared transmit FIFO with the device's fixed sizes, the request queue, SETUP / OUT / IN with NAK and STALL, bus reset and enumeration at the speed asked for, start-of-frame interrupts, suspend while the host is idle (up to v0.5.0 also 3 ms after a cable pull); after v0.5.0 the controller starts disconnected after its reset, with DCTL 2 as on a player (measured, MUNIX T40); a computer at the other end (`--usb pc`) or a real one over USB/IP | host mode, DMA, resume and remote wake-up, isochronous timing |
| USB audio chip | the switch in the USB data lines: GPIO0_14 low hands the cable to the board's Realtek ALC5686, high takes it back. The RKNanoD sees an idle bus, the PC another device (`0bda:4a35`, as read from a player), which can play a 48 kHz WAV file through it (`--usb-audio`, since v0.3.0). GPIO0_12 high selects its output [inferred], the amplifier and mute pins act on it | descriptors, so no real computer over USB/IP; microphone, HID, volume |

## Board

| Part | Modelled |
|---|---|
| Panel controller | DCS command subset, addressing modes, scrolling, sleep, the scan-out with tearing ([Display](display.md)) |
| Internal SD-NAND, microSD | SD 2.0 card model, standard capacity for the internal one and SDHC for the microSD, with read latency fitted to the device ([Storage](storage.md)) |
| CS43198 DAC | register model from the data sheet with the unit's reset values, volume, mute, supply switching ([Audio](audio.md)) |
| RTC | PCF8563-class on I2C0, starts at the host's time |
| Keys and wheel | ladder codes, power key, wheel encoder (one detent per step, each phase once, half a detent apart: up B then A, down A then B, resting at A = B; 20 ms per detent, or a script's slower turn; 12 detents per turn on the device). The key line's voltage settles as on the device; contact bounce and noise on request ([keys that aren't perfect](../guide/experiments.md#what-if-the-keys-are-worn)) |
| Jacks | 3.5 mm detect on GPIO0_13 (measured); the 4.4 mm plug changes no input on the AP30 (measured) |

## Bluetooth module

Since v0.3.0. The AP30's Bluetooth is a separate chip on UART1 with its own Bluetooth stack; the firmware sends it short
text commands. The emulator has a stand-in for it that answers as described in the public AP30 documentation: ready
message, scan with names and addresses, connect, reconnect, disconnect, status polls, stream on and off, and the
headphones' play, next and previous buttons. `--bluetooth NAME` puts headphones in reach
([options](../guide/headless.md)).

* **No sound of its own.** The real module very likely digitises the player's analog output, so what headphones would
  play is what `--wav` records. Nothing is encoded, and the sound doesn't stop at the jacks.
* **Words and times as measured** (since v0.5.0; MUNIX T27 and T37, one module and one speaker): ready 1.3 s after power-on, an
  answer 108 ms after each command, the first device 0.34 s into a search, 0.59 s to connect, a search over after 25.7 s. The
  headphones' play key sends `CPOK` and `CCOK` in turns, whatever plays. All times can be [set](../guide/timing.md).
* **Assumed:** 0.7 s between two devices found, 5 s until it gives up on a device that isn't there, and the "disconnected" message.
* **Not modelled yet:** the real module can fall one command behind when a command comes right after its own message.
* **Your own answers:** `bluetooth send` in an [input script](../guide/headless.md) makes the module send any bytes, up
  to 48 a line, starting at the line's time (0.087 ms a byte): two lines a few milliseconds apart are a frame with a pause
  in it. With `--bluetooth none` it says nothing else, so a script can play its whole part or stay silent.
