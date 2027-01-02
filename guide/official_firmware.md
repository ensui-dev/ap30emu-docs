# Official firmware

The emulator runs the official AP30 firmware from **your own copy** of an update image (`HIFIYFnn.IMG`, from the
Hidizs download page or the player). Nothing is downloaded and the image is never written. Tested releases:

| File | Release | State |
|---|---|---|
| `HIFIYF23.IMG` | V1.8.3 (2026-11-23) | boots, settings persist, all formats play, gapless FLAC sample for sample |
| `HIFIYF18.IMG` | V1.7.8 (2026-10-19) | boots, settings persist, all formats play |
| `HIFIYF05.IMG` | factory 5.0.0 (2026-08-19) | boots, settings persist, all formats play |
| `HIFIYF26.IMG` | July 0.0.0 build (2026-07-23) | boots straight to the main menu (this build has no first-boot language list), all formats play; clocks the microSD at 75-80 MHz, which the emulator reports |

"All formats" = WAV, FLAC, ALAC, APE (every compression level), MP3, AAC, Ogg Vorbis. Release history: [hidizs-ap30-docs, firmware releases](https://ap30.ensui.dev/overview/firmware_releases).

## Internal storage

By default the internal flash (SD-NAND, 983 040 sectors) is built at start-up: the boot area's tag sectors, the image
in both firmware slots, an empty settings partition and an MBR + FAT32 user volume. The firmware therefore starts
from factory defaults and formats its user volume on the first boot, as a new player does.

`--emmc FILE` uses a raw dump of a real player's internal flash instead (read-only).
If the dump holds another firmware than the one you name, yours takes its place in the first slot for that run (since v0.6.0; before, the two got mixed).

## Keeping state: `--persist`

Without `--persist`, everything the firmware writes is lost at exit. With `--persist DIR` the writes are kept in
`DIR/internal.cow` and `DIR/microsd-<card>.cow` (one per card) and loaded next time. Since v0.3.0 the folder is made if it's
missing; with v0.2.0 and older, make it first, or nothing is saved. An overlay saved for a different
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

`--sd FILE` uses a card image instead; `--export-sd FILE` writes the card as the firmware left it
(headless runs only).

### Music on the internal storage: `--internal-dir`

The firmware also plays from the player's own storage, without a card. On its first start it formats that storage, so a
folder has to go in after that:

```
build/ap30emu HIFIYF23.IMG --persist ~/.local/share/ap30emu                                    # once: to the menu, then quit
build/ap30emu HIFIYF23.IMG --persist ~/.local/share/ap30emu --internal-dir ~/Music/some-album
```

`--internal-dir DIR` builds the user volume (216 MiB) from the folder. The settings come from the player saved by the first
command, which is not changed; what the firmware writes from then on is kept in a file of its own for that folder's
contents. In the firmware: Files, then the only entry. If the firmware formats the volume after all, the log says
that the files are gone.

`--internal-fs fat16:32K` builds it as FAT16 with 32 KiB clusters instead (default: FAT32 with 512-byte clusters, the
format the firmware makes itself). V1.8.3 plays from both.

If your own firmware writes to this volume: it comes with FAT32's hint for the next free cluster filled in, as a PC leaves
it after copying files. Right after the official firmware has formatted the storage, that hint still points at the first
cluster. Code that searches from there for every new cluster gets much slower as the volume fills: in one case, 108 s
instead of 0.7 s with 122 MB on it. Test that case too.

### Covers

Embedded covers: the firmware shows one only if it is a baseline (not progressive) JPEG of at most 600 x 600 pixels
and 256 KiB; anything else gets the default artwork (seen in the emulator with V1.8.3, and in the firmware's code).
Shrink larger covers before embedding them.

## Library rescans and switching off

The firmware does not look for changed files. It rebuilds its music library (the "Updating Library..." screen) only
when something tells it the contents may have changed. Runs of V1.8.3 with `--persist` (*inferred from emulation*;
they match what a user reported from a device):

| What you do | Rescan at the next chance |
|---|---|
| Pull the card and insert it again while the player runs (F8 in the window, `microsd off` / `microsd on` in a script) | yes, at once |
| Start without the card, then insert it | yes, at insertion (starting without it counts as a card change too) |
| Edit tags, or add or remove files, while the player is off, then start | no: the library keeps the old contents |
| Quit without powering off, then start again | yes, at start-up |
| Power off from the firmware, then start | no |

So in the emulator, "switching off" has two meanings:

* **Powering off** as on a device: hold Power (P or W in the window; `tap power 3s` in a script). The firmware saves
  its state and drops its power line, and the next start is a clean one.
* **Quitting** (Escape, closing the window, `quit` in a script, the end of `--until`): the firmware is cut off
  without saving, like a battery pulled. The next start rescans the library.

To make the library pick up files changed on the host: start, then pull and reinsert the card (F8 twice).

> **Warning**
> This deletes the favourites on that card, in the emulator's `--persist` folder as on a player
> ([why](https://ap30.ensui.dev/firmware/storage_and_filesystems#why-favourites-vanish-after-a-microsd-swap)). To keep them, copy the
> `--persist` folder first.

Without `--persist` every start is a first start: the firmware formats the user volume and builds a new library.
A card that is in from that first start is left alone by the first library scan, which covers the internal storage
only. Opening Library takes the card in and scans it then; from then on every start reads it.

## What to expect

* Speed: the first 20 s from power-on run about 3.5 times faster than real time on a 2017 laptop with the JIT. Heavy
  phases (library scans, decoding high-rate files) can run slower than real time; the window's sound then stutters,
  recorded output (`--wav`) does not.
* The first boot takes a few seconds of emulated time longer than later boots: it formats the user volume.
* USB: with `--usb pc`, plugging the cable in (F5 in the window, `vbus on` in a script) attaches a built-in PC. The
  USB Mode menu appears; File Transfer enumerates as the real player does (`071b:3203`, two drives: the internal
  volume and the microSD slot), and the log shows what the PC found. With `--usbip PORT` a real computer takes the
  PC's place ([Running: connect a real computer](running.md#connect-a-real-computer-usbip)). Without either, the
  cable is a charger.
  "USB Audio" in the same menu hands the cable to the player's USB audio chip, as on the device: the PC finds
  `0bda:4a35`, and leaving with B brings the player's own port back. With
  `--usb-audio FILE.wav` (since v0.3.0) that PC plays a 48 kHz file through it.
* Bluetooth (since v0.3.0): start with `--bluetooth "My headphones"` and choose them in the Bluetooth screen. The
  music keeps coming out of the emulator's normal output ([details](../emulation/peripherals.md#bluetooth-module)).
