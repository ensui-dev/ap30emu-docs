# Checks

Three suites, from fast and self-contained to slow and image-dependent.

## `make test`

Runs in seconds and needs nothing but the build tools; this is what CI runs.

* **C unit tests:** storage (disk layers, FAT32, overlays), audio (PLL chain to sample rate, DAC level and mute,
  RTC), panel (scan-out, tearing at the scan position, beat drift), USB (the device controller and the built-in PC), the UART with the Bluetooth module and the USB audio chip.
* **Instruction tests:** assembled Thumb-2 programs with expected registers, flags and memory: IT blocks, branches,
  SVC, fault escalation, faults on a broken stack, alignment, NVIC priorities, BASEPRI / PRIMASK, tail-chaining,
  exclusives, the JIT's invalidation on self-modifying code, and regression tests for every CPU bug found so far.
* **JIT against interpreter:** 600 random loops with the same registers, flags, memory and cycles
  (`tests/jit_loops.py` runs more).
* **Tool tests:** the image builder and the GPIO-trace decoder.

A developer-only differential test (`tests/diff_unicorn.py`) compares random instructions and instruction sequences,
through the production run loop and the JIT, against Unicorn when it is installed.

Another, `tests/fuzz_firmware.py`, runs firmware that misbehaves: random reads and writes of every register, and test
images with some of their code changed. Whatever a firmware does, the emulator must not crash. It is best run on a build
with the compiler's address and undefined-behaviour sanitizers; the script's first lines say how.

## `make check MUNIX=../munix`

Runs every built MUNIX test image headless and checks its result against what the image is meant to do and, where
one exists, against the device run recorded in MUNIX. See [MUNIX checks](../validation/munix.md).

## `make check-official IMAGE=...`

Takes your own copy of an official image, never prints or stores its content, and works in a temporary folder:

1. **First boot** from a factory-fresh internal flash: the user volume is formatted, the D-pad moves the selection,
   A leaves the first screen, no hardware warning.
2. **Second boot** from the saved overlay: the settings are kept (no language list), no power-off.
3. **Playback** of a generated tone (440 Hz left, 660 Hz right) from microSD: 44.1 kHz, the right frequencies, the
   stock volume curve's level (-43 dB at the default volume), no hardware warning, no underrun that cuts off sound.
4. With `flac`, `ffmpeg` and `lame` installed, in parallel: a noisy three-tone signal as WAV, FLAC and ALAC must
   decode **sample for sample identical**; the tone as MP3 must come out at the right frequencies and level; from
   V1.8.3 on, the signal cut into two FLAC tracks must play **gapless**, identical to the single file across the join.
   With a C compiler, the signal also goes through `tests/apeenc.c` (a small APE encoder of our own) as APE level 5000
   over three frames, identical to the WAV, and as 24-bit APE at level 4000 in file version 3970, identical to the
   same signal as a 24-bit WAV.
5. **Internal storage:** the tone also plays from the player's own storage, without a card.
6. **USB:** in File Transfer the built-in PC finds the player and both of its drives; in USB Audio it finds the
   player's USB audio chip instead, plays a tone through it, and leaving that mode works.
7. **Bluetooth:** the firmware finds, connects and loses a pair of headphones.

Release differences are handled by the image's header date (for example, builds before 2026-08-19 have no
first-boot language list). See [Official-firmware checks](../validation/official_firmware.md).
