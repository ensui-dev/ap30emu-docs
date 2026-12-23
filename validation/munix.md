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
| M3B | DMA into core B's memory, core-B interrupt routing, audio ring placement | the tone plays unbroken from HIGHRAM1 (with core B's memory load), PMU-SRAM and SYSRAM0, at 48 and 88.2 kHz; read off the screen: every DMA reach cell OK and the interrupt routing as modelled (these say nothing about the device); no warning or underrun (no device run yet) |
| M4 | VOP and panel: bands, byte orders, frame times | the picture as on the device; frame times within 0.1 % |
| M4D | DMA to the VOP, 200 MHz | DMA bands and patches drawn, no hardware warning |
| M4N | panel refresh beat | tear drift 0.17 screen widths/s at 16.66 ms (device 0.19) |
| M5 | live input and power monitor | read off the screen: all eight keys at their ladder codes; the wheel at 2 counts per detent both ways; Power, USB; power-off held by USB and done without it |
| M5B | input service, charge screen | short / long / repeat presses, wheel volume, Power; the charge screen with USB from boot, the monitor and back; power-off 2.7 s after unplugging |
| M6A | storage, read-only | read off the screen: both cards identified, the internal chip as measured (standard capacity, byte addressing); FW1 and FW2 CRCs equal the host's for the image; nothing written |
| M6B | SD/MMC with DMA, both cards | reads through DMAC1's handshake on both hosts, no hardware warning, rates as on the device |
| M7A | CS43198 bring-up | the DAC does not answer unpowered, the stock power-up order works, headphone detect reached |
| M7B | first sound, six sample rates | tone and level per rate as on the device; 176.4 kHz 0.68 % fast as on the device; no underrun |
| M7C | mute, audio power cycle, microphone probe | B mutes; Play long powers the path down (DAC off, no answer) and up (stream restarts muted); 88.2 kHz and back; silence from the mute to the end; I2S0 read |

| M7D | microphone probe | read off the screen: LICFG4 at its reset value 0x33 as measured, the six input settings probed, no overrun, ADC at 48 kHz (the ADC data is a stand-in) |
| M8A | WAV playback from the microSD on core A | the test set's 60 s tone unbroken across three gapless files; 48 / 88.2 / 96 / 192 kHz files at their pitch; read off the screen: each file's format, the bad files refused with the right reason, the counters clean, "NO GAP" at the joins; no warning or underrun (no device run yet) |
| M8B | the audio engine on two cores: core B decodes a loaded module | the same as M8A, with decoding on core B |
| M12B | a settings store in the last MiB of the settings partition, across power cuts | three cuts (`--power-cut`): in the first save, inside a record, between two saves; read off the screen: the store opens fresh after the first and OK after the others, sees the torn slots, counts the boots, keeps its settings and counter; the write guard refuses a probe below the area; every write inside the area |

Checks marked "read off the screen" read the text MUNIX draws with `tests/screentext.py`: the emulator's frame is
pixel-exact, so each character is matched against MUNIX's own 5×7 font (loaded from the MUNIX checkout) exactly.

The M8 checks compare every sample of the 441 Hz test tone with the one a period earlier (100 frames at 44.1 kHz):
one dropped, repeated or changed sample anywhere in the 60 s, including the two file joins, fails the check.

The M7C check caught a 0.6 ms burst of tone right after an audio power-up in an earlier M7C build (the DAC returns
unmuted from its power cut and the image re-applied the mute a moment too late); MUNIX moved the mute earlier.
