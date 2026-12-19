# Scripted runs

`--headless` runs without a window, as fast as the host allows, for a fixed amount of emulated time. Results do not
depend on host speed: the same image, script and options give the same frames and audio every time (with a fixed
`--rtc`, since the RTC otherwise starts at the host's clock).

```
build/ap30emu IMAGE.IMG --headless --until 30s --input keys.txt --dump-frame 12s:menu.png --wav out.wav
```

## Input scripts

`--input FILE` takes one command per line, times from the start of the run:

```
1.5s press a          # keys: right up left down function play b a power
1.9s release a
2s   tap play 300ms   # press and release (default 100 ms)
3s   wheel +5         # volume wheel detents, 20 ms apart; + is the firmware's "volume up"
4s   vbus on          # also headphone_35, headphone_44, microsd: on | off
9s   dump out.png     # the panel picture now
10s  quit
```

## Output

| Option | Writes |
|---|---|
| `--dump-frame T:FILE` | the panel picture (296×240 PNG) at emulated time T; repeatable |
| `--dump-on-exit FILE` | the panel picture when the run ends |
| `--dump-every T:PREFIX` | a picture every T (`scan:` = at the end of every panel refresh) |
| `--wav FILE` | the DAC output as 32-bit float stereo WAV at the I2S rate; a rate change starts `FILE-2.wav`, ... |
| `--gpio-trace FILE` | every GPIO output change with its time |
| `--export-sd FILE`, `--export-emmc FILE` | at exit, the card or internal flash as the firmware left it (sparse raw image) |
| `--save-state T:FILE` | the whole machine at emulated time T (load it with `--load-state`, or F10 in the window with `--state FILE`) |

`--load-state FILE` starts from a saved state instead of power-on. Every time on the command line and in the input
script then counts from the state's moment, so a script written for a fresh boot needs its times shifted. A loaded
run continues bit for bit as the run that saved it: same picture, same audio, same instruction counts.

## Debugging

| Option | Does |
|---|---|
| `--log-level N` | 0 errors, 1 warnings, 2 info (default), 3 debug (mailbox messages, I2S starts and stops, underruns, ...) |
| `--log FILE` | log to a file instead of stderr |
| `--strict` | stop at the first [hardware warning](../emulation/hardware_warnings.md) (exit 3) |
| `--stop-on-reset` | stop at the first system reset after boot (exit 4) |
| `--trace-pc A[,A..]` | log registers, flags and IT state whenever a core reaches an address |
| `--watch A[,A..]` | log every CPU or DMA store that changes one of these words |
| `--profile FILE` | sample both cores' PCs every ~1000 cycles |
| `--no-jit` | interpreter only |
| `--no-tearing` | show panel memory directly instead of the scan-out |
| `--quantum TIME` | longest slice one core runs ahead of the other (default 250 ns; larger values lose the official firmware's back-to-back mailbox messages and break playback) |

## Exit status

| Code | Meaning |
|---|---|
| 0 | the `--until` time was reached (or the script said `quit`) |
| 1 | usage error |
| 2 | image rejected (bad magic or header copy, as the boot loader would) |
| 3 | hardware warning with `--strict` |
| 4 | reset, with `--stop-on-reset` |
| 5 | core A locked up or halted |
| 6 | powered off (the firmware released its power hold) |

At the end of every run the log lists both cores' state and instruction counts, each kind of hardware warning with
its first occurrence, I2S underruns (and how many cut off sound), the audio frames written and the sectors read and
written on each card.
