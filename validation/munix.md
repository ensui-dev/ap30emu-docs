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
| M4 | VOP and panel: bands, byte orders, frame times | the picture as on the device; frame times within 0.1 % |
| M4D | DMA to the VOP, 200 MHz | DMA bands and patches drawn, no hardware warning |
| M4N | panel refresh beat | tear drift 0.17 screen widths/s at 16.66 ms (device 0.19) |
| M6B | SD/MMC with DMA, both cards | reads through DMAC1's handshake on both hosts, no hardware warning, rates as on the device |
| M7A | CS43198 bring-up | the DAC does not answer unpowered, the stock power-up order works, headphone detect reached |
| M7B | first sound, six sample rates | tone and level per rate as on the device; 176.4 kHz 0.68 % fast as on the device; no underrun |
| M7C | mute, audio power cycle, microphone probe | B mutes; Play long powers the path down (DAC off, no answer) and up (stream restarts muted); 88.2 kHz and back; silence from the mute to the end; I2S0 read |

The M7C check caught a 0.6 ms burst of tone right after an audio power-up in an earlier M7C build (the DAC returns
unmuted from its power cut and the image re-applied the mute a moment too late); MUNIX moved the mute earlier.
