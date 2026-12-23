# Findings

Behaviour found by running firmware in the emulator. Each is *inferred from emulation*; where the firmware's code or
a device confirmed it, that is said.

## Firmware

| Finding | Status |
|---|---|
| Core B sends two mailbox messages on the same channel (a handshake, then a read request) about 190 core-B cycles apart without waiting for core A to take the first. If core A's interrupt comes late, the first is overwritten and the player waits out a 5 s timeout before the track starts. Core A reads the card inside its mailbox interrupt, so a timer tick that falls due during the read is taken first; with the microSD's measured read time (about 0.7 ms per single block) that happens to roughly one track start in 14 in the older builds. | confirmed in the firmware's code; not seen on a device (depends on core A's interrupt latency) |
| V1.8.3 shows a track's embedded cover only if it is a baseline JPEG of at most 600 x 600 pixels and 256 KiB: a 601 x 601, a 600 x 1000, a 500 x 500 progressive or a 270 KB picture gets the default artwork instead. A 1000 x 1000 cover fails on its size whether baseline or progressive. | confirmed in the firmware's code (V1.7.8); the size limit confirmed on a device (covers shrunk from 1000 to 500 px showed) |
| The library is rebuilt only on a card change (inserted or removed while running, or missing at start-up), after a start that followed no clean power-off, or when Library is first opened with a card the library has not used yet; files changed while the player is off are not noticed. | emulation; matches a user's device report |
| The July 0.0.0 build clocks the microSD at 75-80 MHz in high-speed mode (SD 2.0 allows 50 MHz); later builds use 50 MHz. | confirmed in its code |
| The July 0.0.0 build has no first-boot language list; later builds open Settings → Language when the stored firmware version differs from the running one. | confirmed in the firmware's code |
| Every WAV playback has two I2S underruns: a short 48 kHz session fed only zeros before playback, and the end of the track after the fade-out has reached silence. Neither is audible. | emulation |
| The stock 176.4 kHz PLL setting is outside the PLL's specified range. | measured: it runs 0.68 % fast on the device |
| The stock DMA writes I2S1's transmit data to offset +0x24; the TRM lists only the 0x400-0x7FC window. | emulation (the firmware plays on the device, so the hardware decodes it) |
| With no system zone in the boot area, the firmware would place its settings partition over FW1. | emulation; now a hardware warning for writes to the boot area |
| The stock SD driver fills the FIFO before it sends a write command. | emulation |
| Choosing High gain during playback (V1.8.3, V1.7.8) rewrites the DAC's headphone full-scale setting with the amp running, to a value the data sheet lists as reserved (OUT_FS 01); the data sheet asks for the amp to be powered down first (7.5.1). Whether it pops on a device is not known. | emulation |
| V1.8.3 and V1.7.8 write their settings partition only below sector 0x5CE00 of it (highest 0x5441F with a 5 000-track library; e-book bookmarks at 0x00400; the library's per-track tables grow from 0x01400 and 0x11400, the rest have fixed places): see [Storage](../emulation/storage.md#what-the-official-firmware-writes). | emulation |
| An interrupted first-start format of the user volume is not redone at the next start (V1.8.3, power cut 600 sectors into it). | emulation |
| With its default settings, V1.8.3 turns the screen off about a minute after start-up or the last key; then only Power wakes it (A and the D-pad do nothing), and a finished library build is shown only after that. | emulation |

## Hardware

| Finding | Status |
|---|---|
| The CS43198 comes back from a supply cut with its reset values (unmuted, -60 dB). | measured (MUNIX M7A) |
| After an I2C NAK the controller completes no further phase until its block is reset. | measured (MUNIX M7A) |
| The 4.4 mm plug changes no input the RKNanoD can read. | measured (MUNIX M7A) |
| The panel refreshes at 59.95 Hz and scans along screen columns, right to left. | measured (MUNIX M4N) |

## Emulator bugs the firmware found

The official firmware is a demanding test: it found an IT-block bug in exception return (an interrupted `it ne`
block's next instruction ran unconditionally, which once made the firmware power off at boot), a JIT block that was
not dropped when an overlay rewrote its final branch, a scheduler fault that froze a core running at 4 MHz, and more.
Each has a regression test; the dated record is in
[docs/architecture.md](https://github.com/ensui-dev/ap30emu/blob/main/docs/architecture.md).
