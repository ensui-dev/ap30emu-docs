# MUNIX checks

[MUNIX](https://github.com/ensui-dev/munix) is a free firmware for the AP30. Each of its test images exercises one
part of the hardware and is run on a real player first; the results are recorded in the MUNIX repository. `make check
MUNIX=../munix` runs every built image headless in the emulator and checks it against the image's own criteria and
those device results.

| Image | Tests | Emulator check |
|---|---|---|
| T0 | boot, CPU identity, NVIC, clocks | the UART report matches the device's recorded values (183 lines) |
| T0 (keys) | keys, bit-band, reset | Function and Up through a script; SYSRESETREQ; the action survives in PMU_SYS_REG0 |
| M2 | timers, watchdog, inter-core rounds | the rounds' results as on the device |
| M3 | core B: start, mailbox, PD_HIGH, HIGHRAM | passes; READY, echo and restart times reported next to the device's |
| M3B | DMA into core B's memory, core-B interrupt routing, audio ring placement | the tone plays unbroken from HIGHRAM1 (with core B's memory load), PMU-SRAM and SYSRAM0, at 48 and 88.2 kHz; no warning or underrun (no device run yet) |
| M4 | VOP and panel: bands, byte orders, frame times | the picture as on the device; frame times within 0.1 % |
| M4D | DMA to the VOP, 200 MHz | DMA bands and patches drawn, no hardware warning |
| M4N | panel refresh beat | tear drift 0.17 screen widths/s at 16.66 ms (device 0.19) |
| M6B | SD/MMC with DMA, both cards | reads through DMAC1's handshake on both hosts, no hardware warning, rates as on the device |
| M7A | CS43198 bring-up | the DAC does not answer unpowered, the stock power-up order works, headphone detect reached |
| M7B | first sound, six sample rates | tone and level per rate as on the device; 176.4 kHz 0.68 % fast as on the device; no underrun |
| M7C | mute, audio power cycle, microphone probe | B mutes; Play long powers the path down (DAC off, no answer) and up (stream restarts muted); 88.2 kHz and back; silence from the mute to the end; I2S0 read |

| M8A | WAV playback from the microSD on core A | the test set's 60 s tone unbroken across three gapless files; 48 / 88.2 / 96 / 192 kHz files at their pitch; bad files refused; no warning or underrun (no device run yet) |
| M8B | the audio engine on two cores: core B decodes a loaded module | the same as M8A, with decoding on core B |

The M8 checks compare every sample of the 441 Hz test tone with the one a period earlier (100 frames at 44.1 kHz):
one dropped, repeated or changed sample anywhere in the 60 s, including the two file joins, fails the check.

The M7C check caught a 0.6 ms burst of tone right after an audio power-up in an earlier M7C build (the DAC returns
unmuted from its power cut and the image re-applied the mute a moment too late); MUNIX moved the mute earlier.
