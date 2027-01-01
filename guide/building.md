# Building

## Downloads

Each release on the [releases page](https://github.com/ensui-dev/ap30emu/releases) has one archive per system, built
by GitHub Actions from the tagged source. SDL3 is linked in, so there is nothing else to install. `SHA256SUMS` in the
same release lists each archive's checksum.

| System | Archive | Notes |
|---|---|---|
| Linux x86-64, AArch64 | `ap30emu-VERSION-linux-ARCH.tar.gz` | glibc 2.35 or newer (Ubuntu 22.04, Debian 12, Fedora 36 and later); X11 or Wayland, PipeWire, PulseAudio or ALSA |
| macOS 11 or newer | `ap30emu-VERSION-macos-universal.tar.gz` | one binary for Apple silicon and Intel |
| Windows 10 / 11 x86-64 | `ap30emu-VERSION-windows-x86_64.zip` | run `ap30emu.exe` from a terminal: the log goes there |

The builds are not signed. On macOS, open it once with right-click → Open, or remove the quarantine flag:
`xattr -d com.apple.quarantine ap30emu`. On Windows, SmartScreen may ask once (More info → Run anyway).

`ap30emu --version` prints the version: the release tag, or `git describe` for your own builds.

## Requirements

| What | Why | Needed for |
|---|---|---|
| C11 compiler (gcc or clang) | the emulator | always |
| GNU make, `pkg-config` | the build | always |
| SDL3 (`libsdl3-dev` or your distribution's package) | window and sound | the window build only |
| Python 3 | test harness | `make test`, `make check` |
| `arm-none-eabi` binutils (`as`, `ld`, `objcopy`) | assembled instruction tests | `make test` |
| `arm-none-eabi-gcc` | test programs written in C | some of `make test` (skipped without it) |
| `flac`, `ffmpeg`, `lame` | test files for the codec checks | `make check-official` (skipped without them); `ffmpeg` also checks the APE test encoder in `make test` |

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

`CFLAGS` can be overridden as usual (default `-O3 -g`). Objects built for another configuration (window or headless,
static SDL, another compiler target) are rebuilt automatically.

## Release builds

The release workflow (`.github/workflows/release.yml`) builds every system the same way, and you can repeat it:

```
sh tools/build_sdl3.sh "$PWD/sdl3"      # the pinned SDL3 source release, checksum-checked, as a static library
make SDL_STATIC=1 PKG_CONFIG_PATH="$PWD/sdl3/lib/pkgconfig"
```

* **Linux:** built on Ubuntu 22.04 (x86-64 and AArch64 runners), so the binary runs on that glibc or newer.
* **macOS:** SDL3 for both architectures, the emulator built once per architecture and joined with `lipo`.
* **Windows:** MSYS2 UCRT64 (MinGW-w64 gcc), linked statically: `ap30emu.exe` needs only system DLLs. From Linux,
  `make CC=x86_64-w64-mingw32-gcc` with an SDL3 built for that target cross-compiles it.

Linux runs `make test`; macOS and Windows run the C unit tests (`make test-c`) and the JIT tests
(`tests/jit_smoke.py`, `tests/jit_loops.py`). A tag `vX.Y.Z` publishes the release, with the `CHANGELOG.md` section of
that version as its notes; a tag with a suffix (`v0.5.0-rc1`) is marked as a pre-release.

## Hosts

* **Linux x86-64:** the main target. Hot code is compiled to host code by the JIT (`--no-jit` turns it off).
* **Intel Macs:** the x86-64 JIT runs too.
* **Linux AArch64 and Apple silicon Macs:** an ARM64 JIT compiles the same blocks and the same instructions as the
  x86-64 one. It gives exactly the interpreter's results (checked by instruction counts, frames, checksums and
  decoded audio against `--no-jit`); its speed has not been measured on hardware yet.
* **Windows x86-64:** the x86-64 JIT runs too (the same blocks, the Windows calling convention), about 4 times the
  interpreter's speed under Wine. Names outside ASCII in `--sd-dir` folders need Windows 10 version 1903 or later: the
  emulator's manifest runs it in UTF-8 there.

## Speed

The official firmware keeps core A at 200-225 MHz with a main loop that never sleeps, so real time needs about
200 million emulated instructions per second. With the JIT, 20 s of the official firmware, from power-on, runs in
about 5.5 s of wall time on a 2017 quad-core laptop (27 s with `--no-jit`). Headless results (frames, WAV files) are
identical whatever the host speed; only the window's sound can stutter in heavy phases on a slow host.
