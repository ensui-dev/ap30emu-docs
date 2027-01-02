# Is it my code or the player?

Since v0.4.0. A firmware that stutters now and then may have a fault, or may just be too slow for a card that needs longer than yours. `tools/experiment.py`
(Python 3, in the [source](https://github.com/ensui-dev/ap30emu)) runs it many times with other [timings](timing.md) and shows what changes.

You need a run that can fail: a script with a [`wait`](headless.md#wait-instead-of-a-time) or an [`--expect`](headless.md#judge-by-figures). Behind `--` comes the
usual command:

```sh
python3 tools/experiment.py limit storage.microsd.read_hs x1 x1000 -- \
    ap30emu MY.IMG --headless --sd-dir card --headphone-35 --input play.txt --expect "sound.first < 5.3s"
```

```
                    key.slowest    sound.gaps     sound.first
x1           ok     55.67 ms       0              5.11 s
x1000        FAILS  237.9 ms       0              7.528 s
...
x106.8       FAILS  70.96 ms       0              5.308 s
x103.4       ok     70.96 ms       0              5.287 s

storage.microsd.read_hs: passes at x103.4, fails at x106.8
the AP30's: 93us, so it passes at 103 times that
```

## Four questions

| Command | Question |
|---|---|
| `sweep NAME VALUE VALUE ...` | What happens at these values? |
| `limit NAME GOOD BAD` | Where between these does it start to fail, and how much room is there? `--within 1` searches closer (percent, default 5) |
| `suspects` | Which timing can break it? Slows down each one the run uses, alone, to three times the AP30's (`--factor`) |
| `guesses` | Does my result rest on a value nobody has measured? Tries others for each guessed timing the run uses |

* `suspects` and `guesses` end with exit status 7 if a timing changes the verdict, and print the command that repeats it.
* `--show FIGURE` picks the columns (repeatable; `ap30emu --expect list` has the names). `--jobs N` does N runs at the same time.
* A run that ends with an exit status other than 0 or 7 stops the experiment: that is a fault in the command, not a result.

## What if the hardware misbehaves?

`faults` tries [hardware faults](headless.md#faults-for-driver-tests) one at a time, each in a run of its own: lost, late and false interrupts, DMA channels that stop for
100 ms, chips that don't answer, damaged data from the card. Put a line `FAULT` into the script where they should strike:

```
wait sound 5s
+500ms FAULT        # in the middle of the song
+6s quit
```

```sh
python3 tools/experiment.py faults --jobs 3 -- \
    ap30emu MY.IMG --headless --sd-dir card --headphone-35 --input play.txt --expect "sound.gaps == 0"
```

```
                                sound.gaps     sound.time     run.resets     run.hardware_warnings
no fault                 ok     0              5.88 s         0              0
irq dmac1 lose           ok     0              5.881 s        0              0
irq microsd lose         -      0              5.88 s         0              0                     not tried: it never came
dmac1 5 stall 100ms      FAILS  1              5.783 s        0              0
...
```

* A run that ends in another way because of the fault, such as with the player switched off, is shown with its exit status and counts as failed.
* `not tried`: the firmware doesn't use that interrupt or chip after this moment. `no trace`: every figure is as without the fault. Often nothing was
  there to hit, such as an unused DMA channel. Neither says that the firmware can cope.
* One moment isn't all of them: put `FAULT` also where the firmware starts, opens a file or writes.
* `--only 'dmac1|i2c'` picks some, `--add 'irq dmac1 lose 20'` adds one of your own (repeatable). A failure ends the tool with exit status 7.
* The faults are made up. That one breaks a firmware doesn't mean it ever happens on an AP30.

## What if someone presses anything?

`keys` presses random keys and turns the wheel, for a minute of emulated time per run. Put a line `KEYS` at the end of the script, where that should begin:

```
wait lit 5s
wait still 500ms 10s
+0s KEYS
```

```sh
python3 tools/experiment.py keys --seeds 1-100 --jobs 3 -- \
    ap30emu MY.IMG --headless --sd-dir card --headphone-35 --input start.txt
```

* A run fails if the player resets, switches itself off or misses an `--expect`. At the end the wheel turns down and up again, and the picture has to change within 3 s: a
  firmware that hangs doesn't do that. `--no-alive` leaves this out, for a firmware that doesn't show the volume.
* `--react 10s` gives a slow firmware longer for that last change of the picture.
* If the firmware has a menu item that switches the player off, random keys find it sooner or later. Repeat the run, look, and use `--off-ok` if that is what happened.
* `--plugs` also puts headphones, USB power and the microSD card in and out, `--faults` mixes in the [hardware faults](#what-if-the-hardware-misbehaves). Before the
  last look the cable is out and the card in.
* The seed decides the keys: the same number is the same run, on any computer. `--time 10m` presses for longer, `--keys up,down,a` only these. Power is left out unless
  you name it.
* A failing script is shortened by leaving out lines as long as it still fails with the same exit status, and with or without a reset as before. It is saved as
  `keys-SEED.txt`, and the command to repeat it is printed. `--shrink 0` saves it whole.
* Fix the clock with `--rtc`, or a firmware that shows the time won't run the same way twice.
* No failure in 100 runs doesn't mean there is none. Random keys seldom get deep into a menu: start from different places.

## What if the keys are worn?

Since v0.4.0. All keys but Power share one wire and differ by its voltage. On the AP30 that voltage doesn't jump: for up to 13 ms after a press it passes the levels of
other keys, and after the release it needs 11 to 36 ms, by the model, to count as released. A firmware that believes the first reading takes Down for A. The emulator does the same by
default, fitted to MUNIX M5 and checked against M5B:

| Key | known after, AP30 | emulator |
|---|---|---|
| Right, A | 0 ms | 0 ms |
| Up | 5 ms | 4 ms |
| B | 6 ms | 6 ms |
| Left | 8 ms | 7 ms |
| Down | 11 ms | 11 ms |
| Function, Play | 13 ms | 12 ms |

Three more settings are off, because nobody has measured them. Turn them on to see whether your firmware copes:

```sh
ap30emu MY.IMG --set input.key_bounce=5ms --set input.key_noise=6 --set input.wheel_bounce=1ms
```

| Setting | What it does |
|---|---|
| `input.key_settle` | the time constant of the voltage, 13.6 ms. 0: the jump of v0.3.0 and before |
| `input.key_bounce` | a contact opens and closes for so long at every press and release, Power too |
| `input.key_noise` | each reading is up to so many steps off, of 1023. The keys are about 120 apart |
| `input.wheel_bounce` | the same as `key_bounce` for the wheel's two contacts. The real ones do bounce, for how long isn't known |

They work with `keys` and with `sweep` and `limit`: how much noise until a press goes wrong?

## A music library that is hard on a player

`testlibrary.py` fills a folder with songs for `--sd-dir`. Everything is generated, nothing comes from a real collection:

```sh
python3 tools/testlibrary.py lib --list lib.txt      # over 1000 files, about 85 MB; lib.txt says what is wrong with each
ap30emu MY.IMG --sd-dir lib
```

| Group | What is in it |
|---|---|
| `good` | 300 healthy songs in Artist/Album folders (`--songs`), WAV, FLAC, MP3, AAC, Ogg Vorbis and Opus, of 2 s each (`--seconds`) |
| `names` | 255 characters, many scripts, right to left, emoji, 80 accents on one letter, no extension, 120 names with the same start |
| `tags` | sizes past the end, 4 billion comments, half characters, broken pictures, WAV files with 0 Hz or 0 channels |
| `cut` | each format ending after 0, 1, 3, 11 ... bytes, with a hole in the middle, with 40 wrong bits |
| `wrong` | noise and text named like songs, songs with another format's name, a playlist that names itself |
| `deep` | 15 folders deep, 400 files in one folder, 60 empty folders, a folder called `folder.mp3` |

* `--only tags` or `--skip deep,wrong` picks groups. A group has the same files with and without the others, so you can find out which one causes a problem. `--seed`
  gives another library.
* MP3 needs `lame` or `ffmpeg`, the other compressed formats `ffmpeg`. What can't be made is left out, and the tool says so.
* Give the folder to `keys` to press random keys on it. Let the firmware finish reading the music before `KEYS`.
* A player may refuse a damaged song. It shouldn't stop, reset or lose the healthy ones.

## A card with a damaged file system

Since v0.6.0. A card that was pulled out while something was written, or that is wearing out, has chains that lead nowhere. `damagecard.py` does that to a card image, FAT32 or exFAT:

```sh
ap30emu MY.IMG --headless --until 1ms --sd-dir lib --export-sd card.img     # a card image from a folder
python3 tools/damagecard.py card.img bad.img --list bad.txt                 # bad.txt says what was done to which file
ap30emu MY.IMG --sd bad.img
```

| Damage | What is wrong |
|---|---|
| `loop`, `endless` | the file's cluster chain goes back to its start; with `endless` the size says 4 GB (exFAT: 1 TB) as well |
| `short`, `free`, `bad`, `outside` | the chain ends too early, or runs into a free cluster, one marked as bad, or one past the end of the card |
| `crossed` | two files share clusters |
| `first-zero`, `first-outside` | the file's first cluster is 0 or past the end of the card |
| `checksum`, `file-as-dir` | the long name's checksum is wrong; a song is marked as a folder |
| `dir-loop`, `dir-self` | a folder that never ends; a folder that contains itself |
| `dir-noise`, `dir-outside` | a folder whose contents are noise, or past the end of the card |

* Without `--only` or `--skip`, one image gets all of them, each on a file or folder of its own. All other songs must still be found and play. The folder needs songs of 4 clusters or more.
* `--whole KIND` damages the volume instead: `boot-none`, `boot-cluster0`, `boot-huge`, `fat-noise`, `root-noise`.
* `--times` and `--seed` take more or other files. The image given isn't changed.
* If a run takes long, try one kind at a time. Look at the sectors read at the end of the log: a firmware caught in a loop reads far more than the card's music needs. It may
  also count the songs of a looping folder again and again.
* The run needs time to find the music before you judge it, and a script that waits for a still picture may have to wait longer than with a healthy card.

## What it proves

* "It fails when the card takes 180 times as long" is shown. "The fault is in my code" isn't: that is for you to judge from the room there is.
* `limit` looks for one change between two values. A firmware can pass, fail and pass again; a `sweep` shows that.
* `suspects` tries one timing at a time and doesn't find a fault that needs two slow parts.
* Costs of instructions, memory, DMA and the display bus aren't in the table and stay as they are.
