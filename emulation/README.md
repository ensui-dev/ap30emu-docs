# How the emulator works

ap30emu models the AP30 at the register level: the firmware runs unchanged and talks to emulated peripherals exactly
as it talks to the real chip. There are no firmware-specific shortcuts in the models. When the official firmware
misbehaves, the fix is the hardware behaviour that explains it, never a patch for that firmware.

```mermaid
flowchart LR
  img[RKnanoFW image] --> loader[loader hand-off]
  loader --> A[core A<br/>Cortex-M3]
  A <-->|mailbox| B[core B<br/>Cortex-M3]
  A --- bus[bus + MMIO]
  B --- bus
  bus --- soc[SoC blocks<br/>CRU, timers, GPIO, ADC,<br/>DMA, VOP, SD/MMC, I2C, I2S]
  B --- acc[core-B accelerators<br/>IMDCT36, SYNTH, HIFIACC]
  soc --- board[board<br/>panel, cards, DAC, RTC, keys]
  board --> out[window, PNG, WAV]
```

## Principles

* **One deterministic clock.** Emulated time is a 64-bit picosecond counter with an event queue; one host thread
  runs both cores. The same inputs give the same run, instruction for instruction.
* **Hardware rules as warnings.** Every model knows what corrupts or hangs the real hardware and reports it as a
  [hardware warning](hardware_warnings.md); `--strict` makes the first one fatal.
* **Measured where possible.** Timings and behaviours the data sheets leave open come from measurements on a real
  AP30, mostly MUNIX test images built for the purpose, and each is marked as measured in the code.
* **Read-only inputs.** Firmware images, dumps and card images are opened read-only; writes go to copy-on-write
  overlays.

## Sources

The models are written from the RKNanoD technical reference manual, component data sheets (CS43198 DS1156F2, the SD
physical layer specification), the AP30 hardware specifications kept with [MUNIX](https://github.com/ensui-dev/munix),
the public AP30 documentation ([hidizs-ap30-docs](https://ap30.ensui.dev)), and measurements on a device. No vendor
code or SDK is used. See [Project](../project/README.md).

## Pages

* [CPU and timing](cpu_and_timing.md): the cores, the JIT, the two-core scheduler.
* [Peripherals](peripherals.md): every modelled block at a glance.
* [Display](display.md), [Storage](storage.md), [Audio](audio.md): the larger models.
* [Hardware warnings](hardware_warnings.md): the rules the emulator enforces.

The design document with the full, dated development record is
[docs/architecture.md](https://github.com/ensui-dev/ap30emu/blob/main/docs/architecture.md) in the code repository.
