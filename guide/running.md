# The window

```
build/ap30emu IMAGE.IMG [--zoom 3] [--speed 1] [--mask] [--lines]
```

The window shows the panel at real time, maps keys to the AP30's buttons and plays the DAC output through SDL3.

## Default keys

| Key | AP30 input |
|---|---|
| arrows | D-pad |
| X | A |
| Z | B |
| Tab | Function (left pill) |
| Space | Play (right pill) |
| P or W | Power (wheel push) |
| Page Up / Page Down, mouse wheel | volume wheel |
| F5 | USB power on / off |
| F6 / F7 | 3.5 mm / 4.4 mm plug in / out |
| F8 | microSD in / out |
| F1 | key help |
| F2 | glass mask: the rounded corners of the real glass (radius 60 px) |
| F3 | outline lines: the measured edge and the 62 px layout circle |
| F9 | pause |
| F4 | status line: audio rate, USB, card, headphones, core B |
| F12 | screenshot |
| R | record the screen as an animated GIF (`ap30emu-NNN.gif`); R again stops |
| F11 | save state (to `ap30emu.state`, or `--state FILE`) |
| F10 | load state |
| Esc | quit |

## Configuration

Key bindings and start-up settings come from one file: the one given with `--config FILE`, else `ap30emu.toml` in the
current folder, else `~/.config/ap30emu/config.toml` (in `$XDG_CONFIG_HOME/ap30emu` if that is set; on Windows
`%APPDATA%\ap30emu\config.toml`). Command-line options override the file.

```
build/ap30emu --print-config > ap30emu.toml    # write the defaults, then edit
```

| Section | Holds |
|---|---|
| `[keys]` | `action = ["SDL key name", ...]` for every input action |
| `[window]` | zoom, overlays, speed |
| `[board]` | battery voltage, plugs at start-up, which jack the DAC's detect pin sees |

## Drag and drop

Drop a firmware image on the window to restart the emulator with it, with the same options; drop a `.state` file to
load it. A start-up error (a missing or damaged image, a wrong card folder) is shown in a message box as well as on
the terminal, so a double-clicked emulator on Windows still says what went wrong.

## Save states

F11 saves the whole machine: both cores, all memory, every device, the panel, the DAC, the cards and everything the
firmware wrote to them. F10 loads it, and the emulation continues exactly as it would have from that moment. Boot
once to the menu you need, or into a track, save, and start from there next time:

```
build/ap30emu HIFIYF23.IMG --sd-dir ~/Music --state hifiyf23-menu.state     # F11 at the menu, F10 to go back
```

A state belongs to the emulator build that wrote it, to one image and to the same cards (`--sd`, `--sd-dir`,
`--microsd`, `--emmc`, `--internal-dir`, the folders' contents included) and the same USB setting (`--usb charger`,
`--usb pc`, `--usbip`). A state that doesn't match is refused before anything changes. The window, sound device, recordings and
input scripts are not part of a state. With `--usb pc` the computer at the other end of the cable is: a state saved
mid-enumeration or mid-transfer continues exactly. A USB/IP client can't be saved, so after loading with `--usbip`
the computer sees the device disconnect and plugs it in again (bus reset, enumeration); a client attached at the
time has to attach again.

## Sound

The window plays what the emulated DAC outputs, after its volume and mute. `--no-audio` turns sound off;
`--wav FILE` records it at the same time (see [Scripted runs](headless.md)).

## Board state

| Option | Effect |
|---|---|
| `--battery MV` | battery voltage seen by the ADC (default 3950 mV) |
| `--vbus` | USB power connected from the start (a player that is off then starts in its charge screen) |
| `--usb pc` | the cable leads to a computer: plugging it in shows the USB Mode menu, File Transfer connects (the log shows what the computer sees); default `charger` |
| `--headphone-35`, `--headphone-44` | a plug in from the start |
| `--microsd`, `--sd FILE`, `--sd-dir DIR` | a card in the slot (blank 1 GiB FAT32, an image file, or built from a folder) |
| `--internal-dir DIR` | the internal storage's user volume (216 MiB) built from a folder. The official firmware formats it on a first start: see [music on the internal storage](./official_firmware.md#music-on-the-internal-storage---internal-dir) |
| `--internal-fs fat32\|fat16[:CLUSTER]` | its file system: FAT32 with 512-byte clusters by default (up to `2K`), or FAT16 with `4K` (default) to `32K` |
| `--sd-fs fat32\|exfat[:CLUSTER]` | the file system of a built card (`--sd-dir`, blank `--microsd`): FAT32 (default) or exFAT, cluster size such as `32K` or `128K` (default by card size); exFAT files and folders are contiguous (NoFatChain) |
| `--sd-read-latency US` | the microSD's read access time before each command's first block, in µs. The default matches the card MUNIX M6a and T11 measured (about 0.9 ms per single-block read at 24 MHz, 0.73 ms at 48 MHz; reads that stay in the 4 KiB page read last take about 0.2 ms, or this value if lower); `m6a` names the default |
| `--rtc "Y-M-D H:M:S"` | the RTC's time at power-on (default: the host's local time) |
| `--fw2` | the first start is from the second firmware slot, as if the loader had fallen back to it |
| `--fw2-image FILE` | another firmware image in the second slot (default: the same one in both); see [the two firmware slots](../emulation/storage.md#the-two-firmware-slots) |

## Connect a real computer (USB/IP)

`--usbip PORT` makes the emulated player's USB port reachable over the network with the USB/IP protocol. A computer
that attaches it sees the player as if it were plugged in: in File Transfer, its internal volume and microSD card
become two disks you can browse, copy to and from, and eject.

On Linux (the `usbip` tools, usually a package of that name; the kernel module `vhci-hcd`):

```sh
sudo modprobe vhci-hcd
ap30emu HIFIYF23.IMG --usbip 3240 --persist ~/ap30-state   # then F5 (cable in), choose File Transfer
sudo usbip attach -r 127.0.0.1 -b 1-1                      # the two disks appear (lsblk)
sudo usbip detach -p 0                                     # when done (eject the disks first)
```

* The device can be attached once the player is connected: cable in (F5), File Transfer chosen. The log says
  `usbip: device 071b:3203 ready to attach as bus id 1-1`.
* Without `--persist`, everything written to the disks is gone when the emulator exits.
* It listens on 127.0.0.1 only; `--usbip 0.0.0.0:3240` accepts other machines (a VM, WSL, another computer on your
  network): only do that on a network you trust, USB/IP has no authentication.
* On Windows, [usbip-win2](https://github.com/vadimgrn/usbip-win2) attaches it.
* Unplugging (F5) or a reset of the player detaches it from the computer.
* Headless runs (`--headless --usbip ...`) keep to wall time, since the computer's timeouts are in real time.
