# Scripted runs

`--headless` runs without a window, as fast as the host allows, for a fixed amount of emulated time. Results do not
depend on host speed: the same image, script and options give the same frames and audio every time (with a fixed
`--rtc`, since the RTC otherwise starts at the host's clock).

```
build/ap30emu IMAGE.IMG --headless --until 30s --input keys.txt --dump-frame 12s:menu.png --wav out.wav
```

Without `--until`, a headless run stops after 10 seconds of emulated time.

## Input scripts

`--input FILE` takes one command per line, times from the start of the run:

```
1.5s press a          # keys: right up left down function play b a power
1.9s release a
2s   tap play 300ms   # press and release (default 100 ms)
3s   wheel +5         # volume wheel detents, 20 ms apart; + is the firmware's "volume up"
3.5s wheel -2 250ms   # a slow turn: 250 ms per detent
4s   vbus on          # also headphone_35, headphone_44, microsd: on | off
4s   microsd hang     # the inserted card stops answering; `microsd ok`: it answers again
4s   set storage.microsd.read_hs x5  # change a timing from here on (since v0.4.0, names: --list-timings)
4s   microsd write_pause 95ms  # the next write to it takes that long, once (since v0.4.0; `internal write_pause`: the internal flash)
4s   irq dmac1 lose 2     # the next 2 interrupts of DMAC1 never arrive
4s   dmac1 3 stuck disable 20ms   # DMA channel 3 runs on for 20 ms when the firmware disables it
4s   microsd bad_crc 3   # the next 3 data blocks read from it arrive damaged (CRC error; default 1)
4s   microsd no_start 3  # ... or do not arrive at all (start-bit error): the transfer ends there
4s   microsd swap     # with the slot empty: the next card put in is the --second-microsd one (since v0.3.0)
5s   battery 3600     # battery voltage in mV from now on
6s   battery 3300 60s # ... or a linear change from the current voltage over 60 s (10 ms steps)
6s   battery load 200 # the player draws 200 mA from now on (with --battery-model; after v0.5.0)
6s   charger done     # the charger stops though the cable is in (full, too hot or cold, a fault); `charging`: it goes on (since v0.4.0)
8s   bluetooth next   # a button on the headphones: play, next, previous; on / off switches them (since v0.3.0)
8s   bluetooth send CV1   # the Bluetooth module sends these bytes; \xNN for unprintable ones (since v0.3.0)
7s   reset            # a system reset, as the watchdog's: RAM is kept
7s   reset firmware   # as if the firmware restarted the player itself: clocks, pins and timers are kept too (since v0.4.0)
8s   power_cut        # the supply fails and comes back at once: RAM is lost, the firmware boots anew
9s   dump out.png     # the panel picture now
10s  quit
```

Without `--until` a run lasts until the script's `quit` (since v0.4.0; 10 s before), or 10 s without one. The window can write a script for you: see
[Repeat a session exactly](running.md#repeat-a-session-exactly).

### Faults for driver tests

Since v0.4.0. A driver has code for hardware that doesn't answer, and on a healthy player it never runs. These lines make it run. None of them is known from a
real AP30: they are made up for tests.

| Line | What happens |
|---|---|
| `irq LINE lose [N]` | the next N interrupts (default 1) of this line never reach the core. The block still shows its cause, so a driver that looks finds it. No further one comes until the firmware clears the cause. Only interrupts that a core has enabled count |
| `irq LINE late TIME [N]` | the next N arrive TIME later. If the driver has given up by then and cleared the cause, they arrive all the same, unless it also cleared what is pending in the interrupt controller. That finds races between a time limit and the handler, which a lost interrupt doesn't |
| `irq LINE raise` | one arrives without a cause |
| `dmac1 CH stall [TIME]` | the channel moves nothing and never ends. It can be disabled |
| `dmac1 CH stuck [WHAT] [TIME]` | the channel doesn't stop. `suspend`: it ignores CFG.CH_SUSP, moves on and shows FIFO_EMPTY as 0. `disable`: its ChEnReg bit stays set and it moves on; the disable takes effect when the time is over. `both`: the default |
| `i2c0 nak [N]` | the next N addresses sent on this bus get no answer. I2C0 has the clock chip, I2C1 the DAC. As on the AP30, the block then hangs until it is reset |
| `hifiacc stall N` | the N-th run of HIFIACC since power-on takes its input but gives no output and never reports its end, until it is stopped or the block is reset; later runs work. `hifiacc stall N always`: every run from that one on. How a stall ends on the real block isn't known, so this is an assumption |
| `dac pdn_done never`, `late TIME`, `normal` | the DAC reports too late or never that it has powered down. It does power down; only the report is missing. Shows whether a player gives up waiting |
| `dac xtal_ready never`, `late TIME`, `normal` | the same for the report that its crystal runs |
| `microsd unreadable next [N]` | the next N sectors the firmware reads (default 1) can't be read any more: no data comes and the card reports an error. Writing such a sector repairs it |
| `microsd unreadable FIRST-LAST` | these sectors, counted from the start of the card, at most 256. `unreadable none`: all can be read again |
| `microsd read_fails [N]` | the next N attempts to read a sector fail (default 1) in the same way, then everything works again: does the driver try once more? |
| `microsd write_fails [N]` | the next N sectors written are lost. The card takes the data as usual, keeps the old contents and sets the error bit (19) in its next status. The controller sees nothing, so a driver that doesn't ask for the status loses data without noticing |
| `microsd read_only` | the card protects itself for good, as worn-out ones can: every write is lost, with status bit 26, and its CSD register says so. `read_only off` ends it |

* `internal` instead of `microsd`: the internal flash. How a card behaves here follows the SD specification; real cards may differ.
* LINE is a number or one of `dmac1`, `dmac2`, `microsd`, `internal`, `usb`, `adc`, `i2s1`, `i2c0` to `i2c2`, `uart0` to `uart5`.
* `dmac2` takes the same lines as `dmac1`. Without a TIME, only a reset of the DMA controller ends them.
* The log says when a fault hits. If lost or late interrupts, unanswered addresses or failing sectors are left at the end, it says that too: such a run proves nothing about them.
* A channel has one of these faults at a time: the last line counts. `lose 0`, `late 1ms 0` and `nak 0` end what is left.

`microsd bad_crc` and `microsd no_start` work since v0.3.0. Lines with the same time run in the order of the file (since v0.4.0).

### Wait instead of a time

Since v0.4.0. A fixed time breaks when the firmware gets a little slower. A `wait` line goes on as soon as something has happened:

```
wait lit 5s                 # the backlight comes on
wait still 500ms 10s        # the menu is drawn: the picture stays the same for 500 ms
+0s    dump menu.png
+200ms tap down
wait change 1s              # the picture changes
+200ms tap up
wait screen menu.png 2s     # back where it was
```

| Line | Goes on when |
|---|---|
| `wait uart "TEXT" LIMIT` | a UART sends the text, as the log shows it (`uart1` instead of `uart`: only that one). What came since the last wait counts too, or since the text that one waited for |
| `wait screen FILE LIMIT` | the panel shows this picture, pixel for pixel: a 296×240 PNG, or one the script itself dumps further up |
| `wait change LIMIT` | the picture is another one than before the last key or command |
| `wait still TIME LIMIT` | the picture has stayed the same for TIME |
| `wait lit LIMIT`, `wait dark LIMIT` | the backlight is on, or off |
| `wait sound LIMIT` | something audible has come out since the last key or command |
| `wait silence TIME LIMIT` | nothing audible has come out for TIME |

* A wait begins when all lines above it are done, a `tap` with its release. It has no time of its own.
* Times after it are written `+TIME` and count from its end.
* The last word is the limit in emulated time (`0s`: it has to be so now). When it passes, the run ends with [exit status 7](#exit-status), and the log says what
  was missing; for a picture also how many pixels differ, and where.
* The log says how long each wait took, for example `change, 0.034080 s after the last key or command`: from the key to the end of the first
  screen refresh that shows something new.
* Without `--until`, a script with waits ends the run after its last line.
* To leave out a clock or the battery, make that part of the picture transparent in an image editor.
* The keys share one wire, so the firmware may miss a key that goes down in the same moment another one is released. Leave 100 ms or more.

`--expect-text TEXT` ends the run with exit status 7 if no UART has sent the text by the end, `--fail-text TEXT` as soon as one sends it. Both work with and without a
script and can be repeated. What a UART says depends on the firmware: look at the `uart1>` lines in the log first.

When the firmware powers the player off, the run ends with exit status 6. If the script presses Power or connects USB
power later, the run goes on instead: the player stays off until then and starts again, as on the device. What the
firmware wrote before shutting down is still on its storage, so one run can test a shutdown and what comes back after it:

```
10s  press power      # hold Power until the firmware shuts down
14s  release power
18s  tap power 2s     # switch it on again
28s  dump after.png
```

### Judge by figures

Since v0.4.0. `--report FILE` writes a run in figures, as JSON (`-`: to the output). `--expect` lets the run fail with exit status 7 when a figure isn't as you
want it, and can be repeated:

```
ap30emu MY.IMG --headless --sd-dir card --input play.txt --report run.json \
    --expect "sound.gaps == 0" --expect "key.slowest < 100ms" --expect "core_a.load < 40%"
```

| Figure | Is |
|---|---|
| `key.median`, `key.slowest` | from a key or wheel step to the end of the first screen refresh that shows a change |
| `key.count`, `key.unanswered` | how many keys that covers, and how many of them changed nothing within 1 s |
| `sound.gaps`, `sound.longest_gap` | times the firmware delivered sound too late and cut it off |
| `sound.first`, `sound.time` | when the first sound came out, and for how long there was any |
| `core_a.load`, `core_b.load` | share of the run in which the core executed instructions, at whatever clock it had |
| `microsd.*`, `internal.*` | commands, sectors read and written, share of the run it was in use, the longest programming after a write |
| `screen.first_light`, `run.time`, `run.resets`, `run.hardware_warnings` | the rest |

* `ap30emu --expect list` prints them all. Compare with `<`, `<=`, `>`, `>=`, `==` or `!=`. Times need a unit: `s`, `ms` or `us`.
* What never happened is `null` in the file, and no expectation about it is met: `sound.first < 5s` also fails when there was no sound at all.
* A clock or an animation that moves by itself can answer a key that did nothing. Keys pressed while the screen is dark aren't counted, nor one that another
  key follows before the picture has changed.
* `sound.gaps` counts what the hardware sees. A firmware that fills in silence itself when it is late has no gap here, even if you can hear one.
* The figures are the emulated player's. They don't depend on the computer, and are as good as [the timings](timing.md) they come from.

## Output

All of these except `--wav`, `--i2s-wav` and `--gpio-trace` need `--headless`.

| Option | Writes |
|---|---|
| `--dump-frame T:FILE` | the panel picture (296×240 PNG) at emulated time T; repeatable (up to 32 times in v0.2.0, without a limit after it) |
| `--dump-on-exit FILE` | the panel picture when the run ends |
| `--dump-every T:PREFIX` | a picture every T (`scan:` = at the end of every panel refresh) |
| `--wav FILE` | the DAC output as 32-bit float stereo WAV at the I2S rate; a rate change starts `FILE-2.wav`, ... |
| `--i2s-wav FILE` | the samples as the firmware sends them to the DAC, bit for bit and before its volume, as 32-bit integer stereo WAV (16-bit samples sit in the upper half); a rate change starts `FILE-2.wav`, ... (since v0.3.0) |
| `--gpio-trace FILE` | every GPIO output change with its time |
| `--export-sd FILE`, `--export-emmc FILE` | at exit, the card or internal flash as the firmware left it (sparse raw image) |
| `--gif FILE` | the screen as an animated GIF, 25 frames per emulated second, only the changed area per frame |
| `--save-state T:FILE` | the whole machine at emulated time T (load it with `--load-state`, or F10 in the window with `--state FILE`) |
| `--write-log FILE` | one line per write command to either card: emulated time, device (`internal` or `sd`), first physical sector, count |

Pictures show the panel's memory whether its backlight is on or not; the log says when the backlight goes off and
on (`board: backlight off`), and when a picture is taken or a script presses a key while it is off. The official firmware turns the
screen off about a minute after the last key, MUNIX after 30 seconds, and with both only Power wakes it. So a run whose pictures are black
or stop changing may just have a dark screen: `tap power` first, then `wait lit 2s`.

`--load-state FILE` starts from a saved state instead of power-on. Every time on the command line and in the input
script then counts from the state's moment, so a script written for a fresh boot needs its times shifted. A loaded
run continues bit for bit as the run that saved it: same picture, same audio, same instruction counts. Another version of the emulator may refuse a saved state.

## Debugging

| Option | Does |
|---|---|
| `--log-level N` | 0 errors, 1 warnings, 2 info (default), 3 debug (mailbox messages, I2S starts and stops, underruns, ...) |
| `--log FILE` | log to a file instead of stderr |
| `--strict` | stop at the first [hardware warning](../emulation/hardware_warnings.md) (exit 3) |
| `--stop-on-reset` | stop at the first system reset after boot (exit 4) |
| `--gdb [ADDR:]PORT`, `--gdb-wait` | let GDB connect, and wait for it before the start; `-s` = port 1234, `-S` = wait; since v0.4.0 (see [Debugging with GDB](debugging.md)) |
| `--symbols FILE.elf` | function names behind the code addresses in the log; repeatable; since v0.4.0 (see [Names in the log](debugging.md#names-in-the-log)) |
| `--trace-pc A[,A..]` | log registers, flags and IT state whenever a core reaches one of these addresses (up to 32; names with `--symbols`) |
| `--watch A[,A..]` | log every CPU or DMA store that changes one of these words, through any alias (core B's HIGHRAM0 at 0), and every CPU write to a device register at one of them (up to 16) |
| `--usbip [ADDR:]PORT` | export the USB device over USB/IP; the run then keeps to wall time (see [Running](running.md#connect-a-real-computer-usbip)) |
| `--second-microsd PATH` | another card, an image or a folder, for `microsd swap` (since v0.3.0) |
| `--usb-audio FILE.wav` | with `--usb pc`: the PC plays this file (48 kHz) as soon as the player is in USB Audio mode (since v0.3.0) |
| `--bluetooth NAME[=AA:BB:CC:DD:EE:FF]` | headphones in reach of the Bluetooth module, up to 6 (repeat the option); `none`: the module doesn't answer (since v0.3.0) |
| `--trace-dev NAME[,NAME]` | log every register access to these devices (`usb`, `grf`, `mailbox`, ...) |
| `--profile FILE` | sample both cores' PCs every 997 cycles of running (sleep is not sampled, so samples × 997 / clock = busy time); with `--symbols` the log ends with the busiest functions |
| `--no-jit` | interpreter only |
| `--ram-init random[:SEED]` | fill all RAM with noise at power-on, as a cold device has, instead of zeros: firmware that reads memory it never wrote behaves differently per seed (the same seed repeats exactly) |
| `--loader FILE\|flash\|builtin` | run a boot loader's own code at every start (see [Run the real boot loader](boot_loader.md)); since v0.5.0 |
| `--install FILE` | put another firmware image over FW1 before the start, as an installation does, and start it (see [below](#test-an-update-over-a-used-player)); since v0.4.0 |
| `--power-cut DEV:N[b]` | cut the power after N sectors (N bytes with `b`) of write data to `internal` or `sd`, then power on again (see [Storage](../emulation/storage.md#writes-and-power-cuts)); repeatable |
| `--power-cut-torn MODE` | what the sector in progress holds after a cut: `mix` (default), `old` or `ecc` (unreadable until written again) |
| `--sd-write-abort MODE` | CMD0 or a power-off while a card still programs: `keep` (default: a hardware warning only) or `lose` (those sectors are unreadable until written again); since v0.4.0 |
| `--host-report` | log at the end how fast the computer was (see [Is it my computer?](running.md#is-it-my-computer)); since v0.4.0 |
| `--set NAME=VALUE`, `--timing PRESET`, `--list-timings` | change the player's timings, or list them; since v0.4.0 (see [Timings](timing.md)) |
| `--sd-write-busy US[+PER][:LONG:EVERY[:SEED]]` | how long the microSD programs after a write command (default `950:26200:5000`, measured), PER more for each sector, and LONG for every EVERY-th one, with SEED at random; since v0.4.0 (see [Storage](../emulation/storage.md#write-times)) |
| `--internal-write-busy ...` | the same for the internal flash (default `395+36` since v0.5.0, 755 in v0.4.0, 250 before); `755:94600:18` has the pauses one AP30 showed when saving settings; since v0.3.0, PER and SEED after it |
| `--no-power empty\|hang` | what core A finds in core B's memory and the mailbox while their power is off: nothing (reads give 0, stores are lost, as measured), or the bus hangs, as the emulator assumed up to v0.4.0 (since v0.5.0) |
| `--bus-hang watchdog\|hold` | whether the watchdog ends an access that [hangs the bus](../emulation/hardware_warnings.md#a-hung-bus-and-the-watchdog) (since v0.4.0) |
| `--rom-write ignore\|fault\|stop` | what a store to the boot ROM (core A, 0 to 0x3FFF) does: nothing, as on the AP30 (default), or a bus fault, to find stores through a null pointer; since v0.3.0 (see [Peripherals](../emulation/peripherals.md)). `stop` (since v0.4.0) ends the run there with the registers, exit 3 |
| `--warm-reset device\|no-gpio\|clean` | what stays as it was after a reset by the firmware: as on the AP30 (default), the same but with the GPIOs reset, or nothing, as up to v0.3.0; since v0.4.0 (see [CPU and timing](../emulation/cpu_and_timing.md#what-a-reset-keeps)) |
| `--dwt on\|off` | the cores' data watchpoints: on, as on the AP30 (default), or a chip without them; since v0.4.0 (see [CPU and timing](../emulation/cpu_and_timing.md#watchpoints-and-late-bus-faults)) |
| `--dwt-delay N` | cycles from a buffered store to its watchpoint's exception (default 2); since v0.4.0 |
| `--late-bus-faults N` | cycles from a buffered store to its bus fault (default 5); `off`: at once and with its address, to find the place; since v0.4.0 |
| `--no-tearing` | show panel memory directly instead of the scan-out |
| `--dac-hp-detect J` | the jack wired to the DAC's headphone-detect pin: `none` (default), `3.5` or `4.4` |
| `--jit-hot N` | translate a block after N arrivals (default 8; 1 = at once, for testing the JIT) |
| `--quantum TIME` | longest slice one core runs ahead of the other (default 250 ns; larger values lose the official firmware's back-to-back mailbox messages and break playback) |

## Test an update over a used player

Since v0.4.0. `--install` writes a new image over the first firmware slot and leaves the rest of the internal flash alone, so
settings and files must survive:

```sh
ap30emu OLD.IMG --persist player                       # use it: change settings, build the library
ap30emu OLD.IMG --persist player --install NEW.IMG     # the update; NEW starts with what OLD left
ap30emu OLD.IMG --persist player                       # it stays installed
```

Keep giving `OLD.IMG`: the folder belongs to it. With `--emmc DUMP` the dump itself isn't changed. The official firmware's own updater
isn't involved; its steps run when you update inside the firmware.

## Did the sound change?

Since v0.4.0. Record both runs with `--i2s-wav`, then compare them (Python 3, no other packages):

```sh
python3 tools/compare_sound.py quiet.wav busy.wav --min 20
```

It lines the files up at their first sound, compares every sample to the end of the shorter one, and prints `same` (exit 0) or the
place of the first difference (exit 1). Exit 2: nothing to compare, or less than `--min` seconds. Any gap or lost sample is a difference.

## Measure the sound, also of a real player

After v0.5.0. A recording from a headphone jack never matches sample by sample: it starts at another time, at another level, and its clock runs
a little differently. `tools/measure_sound.py` (Python 3, no other packages) works with a file of known tones instead:

```sh
python3 tools/measure_sound.py make TONES.WAV --rate 48000          # 23 s: put it on the card and play it
python3 tools/measure_sound.py show recording.wav                   # a recording of it
python3 tools/measure_sound.py compare player.wav emulator.wav      # the difference, first minus second
```

It finds the two marks in the recording and prints, for left and right: the level of a tone per third of an octave against 1 kHz, steps down to
-60 dB, what crosses from one side to the other, the 2nd to 5th harmonic, the noise, and how far the two clocks are apart. For the emulator, record
with `--wav`. For a player, record over an audio input at 24 bits; **start with the volume at 0, without headphones on your ears: the tones are
steady**, and turn off the equaliser and every other effect. A recording shows the whole way, cable and recorder included.

In the emulator the response is flat: it has [no filters](../emulation/audio.md) at its output yet, and no amplifier.

## What happens when the battery runs low?

After v0.5.0. The battery's voltage is fixed unless a script changes it. With `--battery-model` it follows a charge instead: it falls while the
player runs, rises with the cable in, the charger stops when it is full, and an empty battery turns the player off.

```sh
ap30emu MY.IMG --headless --until 5m --battery-model percent=10,times=60        # an hour of the battery per minute
ap30emu MY.IMG --headless --until 5m --vbus --battery-model percent=80,times=60 # the end of a charge
```

| Key | Default | Meaning | Where the default comes from |
|---|---|---|---|
| `percent` | from `--battery` | charge at the start | |
| `mah` | 1200 | capacity | printed on the cell |
| `mohm` | 150 | resistance, milliohms | the 0.1 V a reading falls when the cable is pulled; inferred |
| `load` | 120 | what the player draws, mA | the capacity over the ten hours reviews report; inferred |
| `charge` | 800 | charge current, mA | the charger the board seems to have; not confirmed |
| `times` | 1 | the battery's time runs this many times as fast, up to 3600 | |

`--battery-model on` takes them all as they are. **These figures don't tell how long a real player lasts:** the curve from charge to voltage is
only the rough shape of such a cell, and the load is one figure, whatever the firmware does. Use it to see how firmware behaves with a falling
battery. Firmware still counts its own seconds: with a large `times` the voltage can fall faster than it looks.

## Exit status

| Code | Meaning |
|---|---|
| 0 | the `--until` time was reached (or the script said `quit`) |
| 1 | usage error, a file that is not an AP30 firmware image, or (since v0.3.0) the `--persist` folder can't be used or written |
| 2 | nothing for the boot loader to start: the image is rejected because the copy of its header differs, or the firmware restarted into loader USB mode or MaskROM mode |
| 3 | hardware warning with `--strict`, or a store to the boot ROM with `--rom-write stop` (since v0.4.0) |
| 4 | reset, with `--stop-on-reset` |
| 5 | core A locked up or halted |
| 6 | powered off (the firmware released its power hold) and nothing later in the script starts the player again |
| 7 | a `wait` in the script, an `--expect-text` or an `--expect` didn't come true, or a `--fail-text` came (since v0.4.0) |

At the end of every run the log lists both cores' state and instruction counts, each kind of hardware warning with
its first occurrence, I2S underruns (and how many cut off sound), the audio frames written and the sectors read and
written on each card.
