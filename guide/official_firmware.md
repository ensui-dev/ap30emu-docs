# Official firmware

The emulator runs the official AP30 firmware from **your own copy** of an update image (`HIFIYFnn.IMG`, from the
Hidizs download page or the player). Nothing is downloaded and the image is never written. Tested releases:

| File | Release | State |
|---|---|---|
| `HIFIYF23.IMG` | V1.8.3 (2026-11-23) | boots, settings persist, all formats play, gapless FLAC sample for sample |
| `HIFIYF18.IMG` | V1.7.8 (2026-10-19) | boots, settings persist, all formats play |
| `HIFIYF05.IMG` | factory 5.0.0 (2026-08-19) | boots, settings persist, all formats play |
| `HIFIYF26.IMG` | July 0.0.0 build (2026-07-23) | boots straight to the main menu (this build has no first-boot language list), all formats play; clocks the microSD at 75-80 MHz, which the emulator reports |

"All formats" = WAV, FLAC, ALAC, MP3, AAC, Ogg Vorbis. APE files with high compression need an accelerator filter
that is not modelled yet. Release history: [hidizs-ap30-docs, firmware releases](https://ap30.ensui.dev/overview/firmware_releases).

## Internal storage

By default the internal flash (SD-NAND, 983 040 sectors) is built at start-up: the boot area's tag sectors, the image
in both firmware slots, an empty settings partition and an MBR + FAT32 user volume. The firmware therefore starts
from factory defaults and formats its user volume on the first boot, as a new player does.

`--emmc FILE` uses a raw dump of a real player's internal flash instead (read-only).

## Keeping state: `--persist`

Without `--persist`, everything the firmware writes is lost at exit. With `--persist DIR` the writes are kept in
`DIR/internal.cow` and `DIR/microsd-<card>.cow` (one per card) and loaded next time. An overlay saved for a different
base (another image, dump or layout) is refused rather than applied to the wrong data.

A write to the boot area (physical sectors below 0x2000) raises a hardware warning: on a real player it would
destroy the boot loader and with it the recovery path.

## Music: `--sd-dir`

```
build/ap30emu HIFIYF23.IMG --persist ~/.local/share/ap30emu --sd-dir ~/Music/some-album
```

`--sd-dir DIR` presents a microSD card holding a FAT32 copy of the folder tree, long file names kept. Nothing is
copied into memory: file data is read from the host files on demand. In the firmware: Files → SD Card, confirm
"Update Library?" with a long press of A, select a file, long-press A to play. (The first long press on a file reads
its tags; playback starts with the next.)

`--sd FILE` uses a card image instead; `--export-sd FILE` writes the card as the firmware left it.

## What to expect

* Speed: about real time or a little faster on a laptop-class host with the JIT. Heavy phases (library scans,
  decoding high-rate files) can run slower than real time; the window's sound then stutters, recorded output
  (`--wav`) does not.
* The first boot takes a few seconds of emulated time longer than later boots: it formats the user volume.
* USB: with `--usb pc`, plugging the cable in (F5 in the window, `vbus on` in a script) attaches a built-in PC. The
  USB Mode menu appears; File Transfer enumerates as the real player does (`071b:3203`, two drives: the internal
  volume and the microSD slot), and the log shows what the PC found. With `--usbip PORT` a real computer takes the
  PC's place ([Running: connect a real computer](running.md#connect-a-real-computer-usb-ip)). Without either, the
  cable is a charger.
  USB audio and Bluetooth are not emulated.
