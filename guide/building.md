# Building

## Requirements

| What | Why | Needed for |
|---|---|---|
| C11 compiler (gcc or clang) | the emulator | always |
| GNU make, `pkg-config` | the build | always |
| SDL3 (`libsdl3-dev` or your distribution's package) | window and sound | the window build only |
| Python 3 | test harness | `make test`, `make check` |
| `arm-none-eabi` binutils (`as`, `ld`, `objcopy`) | assembled instruction tests | `make test` |
| `flac`, `ffmpeg`, `lame` | test files for the codec checks | `make check-official` (skipped without them) |

The emulator has no other dependencies; the TOML reader, PNG and WAV writers, FAT32 formatter and JIT are its own
code.

## Commands

```
make                    # build/ap30emu, with the SDL3 window if pkg-config finds sdl3
make HEADLESS=1         # leave SDL3 out: headless only
make test               # unit and instruction tests
make check MUNIX=../munix                      # the MUNIX test images (see Checks)
make check-official IMAGE=/path/to/HIFIYF23.IMG   # your own official image (see Checks)
make clean
```

`CFLAGS` can be overridden as usual (default `-O3 -g`).

## Hosts

* **Linux x86-64:** the main target. Hot code is compiled to host code by the JIT (`--no-jit` turns it off).
* **Other hosts:** the interpreter runs everywhere the C code builds; it is about twice as slow as the JIT.

## Speed

The official firmware keeps core A at 200-225 MHz with a main loop that never sleeps, so real time needs about
200 million emulated instructions per second. With the JIT, 20 s of the official firmware runs in about 12-13 s of
wall time on a laptop-class host. Headless results (frames, WAV files) are identical whatever the host speed; only
the window's sound can stutter in heavy phases on a slow host.
