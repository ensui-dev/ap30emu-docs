# Troubleshooting

The emulator says why it stopped on the terminal, and in a message box if it was going to open a window. Start it from a terminal
if something goes wrong.

| What you see | Reason and remedy |
|---|---|
| No window, and the run ends after 10 s of emulated time | The binary was built without SDL3, or `--headless` is given. Install SDL3 and build again ([requirements](building.md#requirements)), or take a [download](building.md#downloads) |
| `SDL_Init: ... not available` | There is no desktop to open a window on (SSH, a container, a text console). Use `--headless` |
| `cannot open the firmware image` | The path is wrong. Paths count from the folder you are in |
| `is not an AP30 firmware image` | The file is something else: a ZIP archive that is still packed, a web page saved under that name, or firmware for another player. Official files are named `HIFIYFnn.IMG` |
| Exit status 2 | The two copies of the image's header differ, so the player's boot loader would refuse it too. The file is damaged, or the tool that made it changed only one copy |
| `the microSD folder: ...: No such file or directory` | `--sd-dir` needs an existing folder. An empty one gives an empty card |
| `too small for an SD card image` | `--sd` takes an image of a whole card, not a single file. For a folder with music, use `--sd-dir` |
| `--persist: cannot use the folder` | It can't be made or written to, or the name belongs to a file |
| An error about `internal.cow.tmp` or `microsd-....cow.tmp` at the end of the run | v0.2.0 and older do not make the `--persist` folder, and only say so at the end: **nothing was saved**. Make the folder first (`mkdir -p DIR`). v0.3.0 makes it itself |
| An overlay is refused | The files in the `--persist` folder were saved with another image, card or folder. Use one `--persist` folder per image |
| A saved state is refused | It belongs to another build, image, card or USB setting ([save states](running.md#save-states)) |
| `unknown option` for an option described here | The page says "since v0.5.0" next to it: get the [latest release](building.md#downloads) |

## No sound

* Is the music playing, and is the volume up? F4 shows the audio rate in the window, and Page Up turns the volume up.
* `--no-audio` turns the window's sound off. Headless runs play nothing: record them with `--wav out.wav`.
* To find out whether the firmware or your computer is silent, look at the end of the log. `audio: N frames from I2S1, M audible`
  counts what the player's DAC put out. If M is not 0, the emulated player did play.
* The official firmware only reads a file's tags on the first long press of A. The second one plays it.

## Slow, or the sound stutters

* The fast mode (JIT) exists for x86-64 and 64-bit ARM. Elsewhere, and with `--no-jit`, the emulator is several times slower.
* Library scans and files with a high sampling rate are the heaviest work and can run slower than real time. What `--wav` records
  has no gaps from that.
* Close other heavy programs, or run it `--headless`: that goes as fast as the computer can.

## The picture is black or stays the same

* The official firmware turns the screen off about a minute after the last key. Press P (Power) briefly.
* If the window closes by itself and the log ends with `powered off`, the firmware switched the player off. Start the emulator again.
* If the log says that a core locked up or was reset, the firmware crashed. With `--strict` the run stops at the first
  [hardware warning](../emulation/hardware_warnings.md), often close to the cause.

## My new music does not appear

The official firmware looks for new files only after a card change. Read [Library rescans](official_firmware.md#library-rescans-and-switching-off)
first: a card change also deletes that card's favourites.

## Exit status in words

A scripted run ends with a number that a script can check ([table](headless.md#exit-status)):

* **0:** it ran to the end. This does not say that the firmware did the right thing.
* **1:** it did not start, because an option or a file is wrong, or what the firmware wrote could not be saved.
* **2:** the boot loader would refuse this image.
* **3 and 4:** a hardware warning or a reset, if you asked to stop at those.
* **5:** the firmware crashed so badly that the main core stopped.
* **6:** the firmware switched the player off. That is normal if your script held Power.
* **7:** your script waited for something that didn't happen, or a text you asked for didn't come. The log says which line.

## Still stuck?

Open an [issue](https://github.com/ensui-dev/ap30emu/issues) with the command, the last 20 lines of the log and what
`ap30emu --version` prints. A [recorded session](running.md#repeat-a-session-exactly) says more than a description. Never attach firmware, card images or saved states: they contain other people's software or music.
