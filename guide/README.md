# Getting started

Three steps: get the emulator, run a MUNIX test image, then (optionally) your own copy of the official firmware.

## 1. Download or build

Ready-made builds for Linux, macOS and Windows are on the
[releases page](https://github.com/ensui-dev/ap30emu/releases): unpack and run `ap30emu` (`ap30emu.exe` on Windows)
from a terminal. Details in [Building § Downloads](building.md#downloads).

Or build it, on Linux with a C compiler and, for the window, SDL3:

```
git clone https://github.com/ensui-dev/ap30emu
cd ap30emu
make            # build/ap30emu; with SDL3 found by pkg-config you get the window, otherwise headless only
```

More in [Building](building.md). The commands on this site say `build/ap30emu`, as after a build; with a download it is `./ap30emu`
(`ap30emu.exe` on Windows).

This site describes the latest release, v0.5.0. What came with it is marked "since v0.5.0": an older download does not have it.

## 2. Run a MUNIX test image

There is no MUNIX image to download yet: you build it, on Linux, with an Arm compiler (`arm-none-eabi-gcc`) and Python.
MUNIX's [Getting started](https://munix.ensui.dev/overview/getting_started) names the packages and commands. If you only want to run the
official firmware, go on with step 3.

MUNIX builds its images as RKnanoFW files (`build/m4/M4.IMG` and so on):

```
build/ap30emu ../munix/build/m4/M4.IMG                                  # in a window
build/ap30emu ../munix/build/m4/M4.IMG --headless --until 5s --dump-frame 4s:m4.png
make check MUNIX=../munix                                               # every image, checked
```

## 3. Run your own official firmware

The emulator builds the internal flash from the image at start-up, so the firmware sees a factory-fresh player:
it formats its user volume, shows the language list (on most releases) and reaches the main menu.

```
build/ap30emu HIFIYF23.IMG --persist ~/.local/share/ap30emu          # keep settings between runs
build/ap30emu HIFIYF23.IMG --persist ~/.local/share/ap30emu --sd-dir ~/Music/some-album
```

The image file is never written. Everything the firmware writes goes to a copy-on-write overlay, kept in the
`--persist` folder. More in [Official firmware](official_firmware.md).

## Next

* [The window](running.md): keys, configuration, sound.
* [Scripted runs](headless.md): headless mode, input scripts, screen and audio dumps.
* [Timings](timing.md): change how fast the player's parts are.
* [Run the real boot loader](boot_loader.md) From a dump of your player, or one you wrote.
* [Is it my code or the player?](experiments.md) Find the timing that breaks a firmware, and how much room it has.
* [Try a changed firmware](try_a_firmware.md) before you install it.
* [Test your own app, theme or codec](test_your_own.md).
* [Troubleshooting](troubleshooting.md): no window, no sound, a file is refused.
* [Checks](checks.md): the test suites and what they prove.
