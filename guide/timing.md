# Timings

Since v0.4.0. The emulator keeps the player's timings in one table: how long a card programs, when the panel is ready, how long the
Bluetooth module takes to connect. The defaults are the AP30's as far as they are known. You can change each one, to find out
whether a problem is your code or the hardware, or how slow a part may get before your firmware breaks.

```sh
ap30emu --list-timings
```

prints every timing with the AP30's value, the value on this command line, and how well it is known:

| Known | Meaning |
|---|---|
| measured | read off a player |
| fitted | chosen so that the emulator gives what a player measured; it may stand for something else |
| documented | from a data sheet or manual |
| guessed | nothing better is known: don't rely on it |

## Change one

```sh
ap30emu FW.IMG --set storage.microsd.write=20ms      # an absolute time: ns, us, ms, s
ap30emu FW.IMG --set storage.microsd.write=x3        # three times the AP30's
ap30emu FW.IMG --set storage=x2                      # all times in a group (counts stay)
ap30emu FW.IMG --set storage=x2 --set storage.internal=default
```

The factor always means the AP30's value, not the one set before. Later settings win.

## Presets

| `--timing` | What it does |
|---|---|
| `ideal` | both storages answer at once. If the problem goes away, it is about storage timing |
| `slow-card` | an invented bad card: three times slower, a 250 ms pause in every 500th write |
| `flash-pauses` | the internal flash pauses for 94.6 ms as often as one AP30 did when saving settings (see [Storage](../emulation/storage.md#write-times)) |
| `ap30` | back to the AP30's values, for example to undo the configuration file |

Several can be given as a list, `--timing slow-card,flash-pauses`. `--set` wins over them.

## In the configuration file

```toml
[timing]
preset = "slow-card"
set = ["screen.scan=20ms", "storage.internal=x2"]
```

## During a run

In an [input script](headless.md):

```
10s  set storage.microsd.read_hs x20
12s  set storage.microsd.read_hs default
```

What is already under way keeps its time; the next one takes the new value.

## A run that isn't on the AP30's timing says so

The log names each changed value at the start and at the end, and the window's title says "not AP30 timing". The same settings give
the same run on every computer, with or without the JIT. A saved state goes on with the timings of the run that loads it, and the log
says so if they differ: load the same moment twice, with different timings, and compare.

The older options are short for some of these: `--sd-read-latency`, `--sd-write-busy`, `--internal-write-busy`, `--dwt-delay` and
`--late-bus-faults`.

## Which of them did my run depend on?

`--timing-report` logs at the end which timings the run used, how often, and how long they took together. The least known come first:

```sh
ap30emu FW.IMG --headless --until 20s --timing-report
```

From 20 s of the official firmware V1.8.3, without the time stamps and shortened:

```
guessed: nobody has measured these
  storage.internal.write_pause_every 0       3418 x        0.000 ms   0.00 %
fitted: chosen so that measured results come out
  storage.internal.read 100us                1927 x      192.700 ms   0.96 %
  storage.internal.write 755us               3418 x     2580.590 ms  12.90 %
from data sheets and standards
  input.adc_conversion 13us                  1789 x       23.257 ms   0.12 %
```

Here the internal flash was busy with writes for 12.9 % of the run, so its fitted write time matters. That it never pauses is a guess, used 3418 times: worth a
second run with `--timing flash-pauses`.

* A guess with a large share is a reason not to trust the run's timing there. Set it to a few other values with `--set`: if your result stays the same, it doesn't
  depend on the guess.
* A timing at 0 ms with many uses only decided something, such as whether a write pauses.
* Shares are of the whole run, and the firmware may do something else during that time. They can overlap and don't add up to 100 %.
* A [report file](headless.md#judge-by-figures) holds the same under `timings`.

This tells you how well the values are known, not how far your run is from a real player: only a measurement on one can say that. A computer that is too slow is
a separate matter and doesn't change these figures.

## Not in the table yet

What memory accesses and instructions cost, DMA, the display bus, USB packets, and the boot loader's own time, which the emulator
leaves out. [CPU and timing](../emulation/cpu_and_timing.md) says how close those are.
