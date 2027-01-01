# Test your own app, theme or codec

For people who write something for [MUNIX](https://munix.ensui.dev): how to put it on an emulated card, let a script operate the
player, and see at once whether something changed. How to write one is explained there:
[first app](https://munix.ensui.dev/overview/first_app), [making a theme](https://munix.ensui.dev/overview/making_a_theme).

## The card folder

`--sd-dir card` turns the folder `card` into the player's microSD card. MUNIX looks in these places:

| Put this | Here | Image that uses it |
|---|---|---|
| a theme, `*.mthm` | `card/MUNIX/THEMES/` | the player up to MUNIX `87ae156`; later players have their own look and can't use theme files |
| an app, `*.mapp` | `card/APPS/` | the launcher, `M10B.IMG` |
| music | `card/MUSIC/` | both |

The card is built anew at each start. Change a file in the folder, start again, and the new version is on the card. The
folder itself is never written to.

## A script for a theme

`theme.txt`, for a player up to MUNIX `87ae156` without saved settings and one theme on the card:

```
2s    tap up          # Settings is the last row of the menu
2.5s  tap a
3.2s  tap a           # Theme
4s    dump list.png
4.2s  tap down        # Retro is in use; two rows down is the first theme from the card
4.6s  tap down
5s    tap a
6s    dump theme.png
6.2s  tap b
6.8s  tap b
7.6s  dump menu.png
```

```
ap30emu AP30PLAY.IMG --headless --sd-dir card --until 9s --input theme.txt
```

Without `--persist` every run starts with the default settings, which is what a test wants.

## A script for an app

`app.txt`. The launcher sorts the apps by file name. With the three sample apps of M10b, the second one is `hello`:

```
2s    dump before.png
2.2s  tap down
2.6s  tap a
4s    dump app.png
4.2s  tap b           # hello ends with B
5s    dump after.png
```

```
ap30emu M10B.IMG --headless --sd-dir card --until 6s --input app.txt
```

`after.png` shows the launcher again, with the app's exit code in its row.

## A script for a codec

Codecs are part of the image, so build your own player image first. Put a short song into `card/MUSIC/`. The player opens with it
ready, and Play starts it:

```
2s    tap play
4s    dump song.png
```

```
ap30emu AP30PLAY.IMG --headless --sd-dir card --until 9s --input song.txt --wav out.wav
```

The WAV file holds what the DAC puts out: after the volume, with the fade at the start, and with the silence before and after the song.
It is therefore not equal to the decoded file. For a lossless format, compare it with the recording of a WAV or FLAC file
of the same music, from the point where both have started.

## Wait instead of fixed times

Since v0.4.0 a script can wait until the player is ready, and fail by itself when something doesn't happen
([all wait lines](headless.md#wait-instead-of-a-time)):

```
wait lit 5s
wait still 500ms 10s
+0s   tap play
wait sound 3s           # exit status 7 if the song doesn't start
```

## Compare with the last good run

The same image, card folder, script and options give the same pictures and the same sound, bit for bit. So a plain file comparison is
enough:

```
mkdir good
cp list.png theme.png menu.png good/      # once, after you have looked at them
cmp theme.png good/theme.png && echo same
```

* A firmware that shows the time needs a fixed clock: `--rtc "2026-12-01 12:00:00"`.
* A new version of the image can move things by a few milliseconds. Take pictures when the screen is at rest, not during a change.
* If a picture differs, look at it before you replace the good one.

Let the run fail on its own where it can: `--strict` ends it with status 3 at the first
[hardware warning](../emulation/hardware_warnings.md), `--stop-on-reset` with 4 at a reset. All options are in
[Scripted runs](headless.md).

A pass here is not a pass on a player. The time an app needs and how a colour looks on the real screen need the device.
