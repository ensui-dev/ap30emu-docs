# ap30emu

An open-source emulator of the **Hidizs AP30** music player (Rockchip RKNanoD: two Cortex-M3 cores, a 296×240 panel,
SD/MMC storage, a CS43198 DAC). It runs the free [MUNIX](https://github.com/ensui-dev/munix) test images and, from your
own copy, the official firmware: the official firmware boots to its menus and plays music from a folder on your
computer, and MUNIX images pass checks that were measured on a real player.

* **Code:** [github.com/ensui-dev/ap30emu](https://github.com/ensui-dev/ap30emu) (MIT)
* **This site:** [github.com/ensui-dev/ap30emu-docs](https://github.com/ensui-dev/ap30emu-docs) (CC BY 4.0)
* **The AP30 itself:** [hidizs-ap30-docs](https://ap30.ensui.dev): hardware, firmware, formats, recovery
* **Related projects:** [MUNIX, Aerogel and others](project/README.md#related-projects)

Not affiliated with Hidizs or Rockchip. **No firmware is included or downloaded:** official images are your own copy,
and the emulator never writes to them.

## What it is for

* **Trying firmware without a player, or without risking one.** A MUNIX image or a modified official image runs in
  the emulator first; nothing can brick.
* **Seeing what the hardware sees.** Every model knows the hardware's rules and reports a *hardware warning* when
  software breaks one (a write that would corrupt the screen, a clock outside its range, a bus access that hangs the
  real chip).
* **Automated checks.** A headless mode runs scripted key presses, records the screen and the audio output, and
  exits with a status, so firmware changes can be tested in CI.

## Status (2026-12)

| Area | State |
|---|---|
| CPU | both Cortex-M3 cores, exception model, NVIC; interpreter plus JITs for x86-64 and ARM64 hosts |
| SoC | clocks and PLLs, timers, watchdog, GPIO, ADC keys, PWM backlight, both DMA controllers, mailbox, core B with its power domain and accelerators (MP3, FLAC, ALAC, APE) |
| Board | panel with the real panel's tearing, internal SD-NAND, microSD from a host folder, RTC, CS43198 DAC, audio out to WAV or speakers, buttons and volume wheel |
| MUNIX | 40 checks: the test images T0 to T23 and M2 to M13A, and the player ([list](validation/munix.md)) |
| Official firmware | V1.8.3, V1.7.8, the factory 5.0.0 and the July 0.0.0 build boot, keep settings and play WAV, FLAC, ALAC, APE, MP3, AAC, Ogg Vorbis; V1.8.3's gapless FLAC joins sample for sample |
| USB | controller in device mode; File Transfer to a built-in PC, or to a real computer over USB/IP; the USB audio chip playing a file from the built-in PC (since v0.3.0) |
| Bluetooth (since v0.3.0) | a stand-in for the module: find, connect, disconnect, remote buttons; words and times mostly as measured (since v0.5.0), no encoded sound |
| Missing | the USB audio chip for a real computer, its microphone |

How close it comes to a real player: about 84 % by our estimate, with the gaps named in [How accurate is it?](validation/accuracy.md).

Details: [Validation](validation/README.md).

## Start here

* [Getting started](guide/README.md): build, run a MUNIX image, run your own official image.
* [How the emulator works](emulation/README.md): cores, scheduling, peripherals, hardware warnings.
* [Validation](validation/README.md): what is checked, against what, and what emulation has found.

## Layout

```
README.md                    this page
guide/
  README.md                  getting started
  building.md                downloads, build on Linux, release builds
  running.md                 the window: keys, configuration, sound, screenshots
  headless.md                scripted runs: options, input scripts, dumps, traces, exit status
  timing.md                  the player's timings: list them, change them, presets
  boot_loader.md             run the real boot loader, from your player or your own
  experiments.md             is it my code or the player: many runs with other timings
  debugging.md               GDB: breakpoints, watchpoints, steps on both cores
  official_firmware.md       running your own official image: storage, music, persistence, export
  try_a_firmware.md          look at a changed firmware before you install it
  test_your_own.md           scripts for your own MUNIX app, theme or codec
  troubleshooting.md         no window, no sound, refused files, exit status in words
  checks.md                  make test, make check, make check-official
emulation/
  README.md                  design overview
  cpu_and_timing.md          the cores, the JIT, emulated time and the two-core scheduler
  peripherals.md             every modelled block: what is modelled, what is not
  display.md                 VOP, panel controller, scan-out and tearing, backlight
  storage.md                 SD/MMC hosts, cards, the internal flash layout, copy-on-write overlays
  audio.md                   DAC, I2S, ACODEC, core B's accelerators
  hardware_warnings.md       the hardware rules the emulator enforces
validation/
  README.md                  how the emulator is checked
  accuracy.md                how close it comes to a real AP30: an estimate by area, and the known gaps
  munix.md                   MUNIX test images and the device measurements they are compared with
  official_firmware.md       the official-firmware checks across four releases
  findings.md                what running firmware in the emulator has found
project/
  README.md                  licence, clean-room rules, contributing, related projects
  roadmap.md                 what is next
```
