# Run the real boot loader

Since v0.5.0. When an AP30 starts, a small program comes before the firmware: Rockchip's boot loader, from a hidden area at the start of the internal
flash. By default the emulator does that program's work itself and starts the firmware at once. With `--loader` the loader's own code runs instead:

```sh
ap30emu firmware.IMG --loader my_loader.bin
```

It reads the flash through the emulated controller, checks the two firmware slots, writes its messages to the serial port (`uart1>` in the log) and
then starts the firmware. That takes about 1.5 to 2 s, as its messages are slow to send. Everything it does is then right by itself, not because the emulator
imitates it: which slot starts, what a restart does, and what state the firmware finds.

## Where to get one

* **From your own player.** The loader belongs to Rockchip, so none comes with the emulator and none may be passed on. The
  [backup guide](https://ap30.ensui.dev/guides/backup) describes how to read the hidden area: `READ_SECTOR` addresses 0 to 0x1FFF, 4 MiB. Keep only the
  first 512 of the 528 bytes of each sector. The dump also holds your player's serial number: don't publish it.
* **Written by yourself.** A plain binary linked at 0x03000000 that starts with its vector table (stack pointer, then the address of the first
  instruction), 256 KiB at most. The emulator puts it into the flash in the form the chip's boot ROM expects. Keep it in the emulator: a
  player with a broken loader can't be recovered the usual way, because its USB mode is part of the loader.

To use it in every run, put it into the [configuration file](running.md#configuration):

```toml
[boot]
loader = "my_loader.bin"      # from the folder this file is in
```

| `--loader` | |
|---|---|
| `FILE` | put this loader into the emulated flash and run it |
| `flash` | run the one that is there: in a dump of the whole flash (`--emmc`), or changed by an earlier run (`--persist`) |
| `builtin` | the emulator's own hand-off (default) |

The loader lies in the flash five times. Like the chip, the emulator takes the first copy whose header is good, so a damaged one is passed over. If none is good, the run
ends with exit status 2; a player would go into its chip's USB mode.

## The loader's USB mode

Hold Right while the player starts with USB power:

```sh
echo "0s press right" > right.txt
ap30emu firmware.IMG --loader my_loader.bin --vbus --usb pc --input right.txt
```

The log says `FW upgrade mode is detected`, and the built-in PC finds `2207:262d`. With `--usbip PORT` instead of `--usb pc`, programs on a real computer can talk to
it. Reading and writing firmware slots and restarting were tested that way with a small test program, not with rkdeveloptool. Writes go to
the emulated flash only.

As on a player, the first restart out of this mode leads back into it, and the second one starts the firmware.

## What is still missing

* The boot ROM's own work isn't run. After v0.5.0 it takes the time it takes on a player, 41 ms after every reset (fitted to MUNIX T38 and T40;
  `--set loader.boot_rom=TIME`); in v0.5.0 it takes none.
* In v0.5.0, with `--emmc` and a loader, the firmware in the dump starts, not the one on the command line. After v0.5.0 yours takes the place of the first
  slot for that run if the dump holds another firmware.
* A [saved state](headless.md) brings its own loader, or none.
