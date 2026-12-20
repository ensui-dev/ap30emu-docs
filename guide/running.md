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

Key bindings and start-up settings come from `ap30emu.toml` in the current folder, else
`~/.config/ap30emu/config.toml` (Windows: `%APPDATA%\ap30emu\config.toml`), else the file given with `--config FILE`. Command-line options override the file.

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
`--microsd`, `--emmc`, the folder's contents included). A state that doesn't match is refused before anything
changes. The window, sound device, recordings and input scripts are not part of a state.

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
| `--rtc "Y-M-D H:M:S"` | the RTC's time at power-on (default: the host's local time) |
| `--fw2` | boot as if the loader had fallen back to the second firmware slot |
