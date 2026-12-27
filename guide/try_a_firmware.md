# Try a changed firmware before you install it

You have changed an AP30 firmware image, for example its pictures or texts
([how to](https://ap30.ensui.dev/guides/change_a_picture_or_text)), and want to see it run before it goes near a player. In the
commands below, `ap30emu` is the program from a [download](building.md#downloads); if you built it yourself, it is `build/ap30emu`.

## 1. Start it

Use an own folder for its settings, so that it can't mix with another firmware's:

```
mkdir try-changed
ap30emu CHANGED.IMG --persist try-changed
```

The image is only read. Official releases from August 2026 on ask for a language first, as a new player does: choose it with the arrows
and X (the A button). The choice is kept in `try-changed`, and the next start goes to the main menu.

To see that first start again, delete the folder `try-changed`.

## 2. Look at what you changed

Go to every screen that shows the changed picture or text. F12 takes a screenshot. Then do what could break without being visible:

* power it off with P held down (the window closes), and start it again;
* play a song, with `--sd-dir` and a folder of music;
* plug the USB cable in (F5), if you changed anything about USB.

## 3. Repeat it with a script

For something you test often, let a script press the keys. This one is for V1.8.3 and a new `--persist` folder. It takes a picture of
the language list, accepts its first entry, and takes one of the main menu:

```
16s  dump language.png
17s  tap a
22s  dump menu.png
```

```
ap30emu CHANGED.IMG --persist try-script --headless --until 24s --input first-start.txt
```

The settings are saved when the run ends, so delete `try-script` before you repeat it. Run it with the original image and another
folder too, and compare the pictures. The status bar shows the clock: add `--rtc "2026-12-01 12:00:00"` to both runs, and only your
change differs.

Look at the end of the log as well. `HARDWARE` lines that the original does not have are a reason to stop.

## What a good result does not prove

* **That it installs.** The emulator puts the image straight into the player's storage. The update itself, which the old firmware
  carries out from a file on its internal storage, is not part of this test.
* **That it runs on every player.** Timing, power, the real screen and parts that nobody has measured can differ
  ([what is modelled](../emulation/peripherals.md)).
* **That you can go back.** Read about [backups](https://ap30.ensui.dev/guides/backup) and
  [recovery](https://ap30.ensui.dev/guides/recovery) before you install anything.

A bad result does count: an image that hangs here should not go onto a player.
