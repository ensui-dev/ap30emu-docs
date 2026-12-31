# Is it my code or the player?

After v0.3.0. A firmware that stutters now and then may have a fault, or may just be too slow for a card that needs longer than yours. `tools/experiment.py`
(Python 3, in the [source](https://github.com/ensui-dev/ap30emu)) runs it many times with other [timings](timing.md) and shows what changes.

You need a run that can fail: a script with a [`wait`](headless.md#wait-instead-of-a-time) or an [`--expect`](headless.md#judge-by-figures). Behind `--` comes the
usual command:

```sh
python3 tools/experiment.py limit storage.microsd.read x1 x1000 -- \
    ap30emu MY.IMG --headless --sd-dir card --headphone-35 --input play.txt --expect "sound.first < 5.3s"
```

```
                    key.slowest    sound.gaps     sound.first
x1           ok     38.98 ms       0              5.102 s
x1000        FAILS  34.78 ms       0              -
x31.62       ok     38.98 ms       0              5.102 s
x177.8       FAILS  38.98 ms       0              5.302 s
...
storage.microsd.read: passes at x171.4, fails at x177.8
the AP30's: 805us, so it passes at 171 times that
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

## What it proves

* "It fails when the card takes 180 times as long" is shown. "The fault is in my code" isn't: that is for you to judge from the room there is.
* `limit` looks for one change between two values. A firmware can pass, fail and pass again; a `sweep` shows that.
* `suspects` tries one timing at a time and doesn't find a fault that needs two slow parts.
* Costs of instructions, memory, DMA and the display bus aren't in the table and stay as they are.
