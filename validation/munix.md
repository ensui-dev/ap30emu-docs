# MUNIX checks

[MUNIX](https://github.com/ensui-dev/munix) is a free firmware for the AP30. Each of its test images exercises one
part of the hardware or of MUNIX; the results of runs on a real player are recorded in the MUNIX repository. `make check
MUNIX=../munix` runs every built image headless in the emulator and checks it against the image's own criteria and
those device results.

| Image | Tests | Emulator check |
|---|---|---|
| T0 | boot, CPU identity, NVIC, clocks | the UART report matches the device's recorded values (183 lines) |
| T0 (keys) | keys, bit-band, reset | Function and Up through a script; SYSRESETREQ; the action survives in PMU_SYS_REG0 |
| M2 | timers, watchdog, inter-core rounds | the rounds' results as on the device |
| M3 | core B: start, mailbox, PD_HIGH, HIGHRAM | passes; READY, echo and restart times reported next to the device's |
| M3B | DMA into core B's memory, core-B interrupt routing, audio ring placement | the tone plays unbroken from HIGHRAM1 (with core B's memory load), PMU-SRAM and SYSRAM0, at 48 and 88.2 kHz; read off the screen, as on the device: every DMA reach cell OK, the interrupt routing, the copy times within and between SYSRAM0 and PMU-SRAM, and how much core B's load slows copies with HIGHRAM0 (since v0.3.0); no warning or underrun |
| M4 | VOP and panel: bands, byte orders, frame times | the picture as on the device; frame times within 0.1 % |
| M4D | DMA to the VOP, 200 MHz | DMA bands and patches drawn, no hardware warning; nine full-frame times (4.6-40 ms) within 0.1 % of the device, in fact within 2 µs |
| M4N | panel refresh beat | tear drift 0.17 screen widths/s at 16.66 ms (device 0.19) |
| M5 | live input and power monitor | read off the screen: all eight keys at their ladder codes, each known within 2 ms of the time it took on the AP30; the wheel at 2 counts per detent both ways; Power, USB; power-off held by USB and done without it |
| M5B | input service, charge screen | short / long / repeat presses, wheel volume, Power; the charge screen with USB from boot, the monitor and back; power-off 2.7 s after unplugging |
| M6A | storage, read-only | read off the screen: both cards identified, the internal chip as measured (standard capacity, byte addressing); FW1 and FW2 CRCs equal the host's for the image; nothing written |
| M6B | SD/MMC with DMA, both cards | reads through DMAC1's handshake on both hosts, no hardware warning, rates as on the device |
| M7A | CS43198 bring-up | the DAC does not answer unpowered, the stock power-up order works, headphone detect reached |
| M7B | first sound, six sample rates | tone and level per rate as on the device; 176.4 kHz 0.68 % fast as on the device; no underrun |
| M7C | mute, audio power cycle, microphone probe | B mutes; Play long powers the path down (DAC off, no answer) and up (stream restarts muted); 88.2 kHz and back; silence from the mute to the end; I2S0 read |
| M7D | microphone probe | read off the screen: LICFG4 at its reset value 0x33 as measured, the six input settings probed, no overrun, ADC at 48 kHz (the ADC data is a stand-in) |
| M8A | WAV playback from the microSD on core A | the test set's 60 s tone unbroken across three gapless files; 48 / 88.2 / 96 / 192 kHz files at their pitch; read off the screen: each file's format, the bad files refused with the right reason, the counters clean, "NO GAP" at the joins; no warning or underrun (no device run yet) |
| M8B | the audio engine on two cores: core B decodes a loaded module | the same as M8A, with decoding on core B |
| M10A | unprivileged tasks, 13 ways for one to end | read off the screen: 13 of 13 end as expected, no reset, the heartbeat never more than 1 ms late |
| M10B | apps loaded from the microSD | read off the screen: the list and its refusals; five crash tests end with the causes the device showed, each at the right instruction of the app; load times |
| M11A | an app that corrupts memory on purpose, 7 ways | read off the screen: writes next to its own memory end the app; writes to kernel code, a task record and the vector table each reboot the player with the reason, and the music comes back; two writes nobody looks at go unnoticed: all as on the device |
| M11B | WebAssembly apps in an interpreter | read off the screen: ten test cases end with the device's exit codes; the kill chord takes 1 001 ms (device 1 001); an app starts in 10.0-10.2 ms (device 10.4-12.3) |
| M12B | a settings store in the last MiB of the settings partition, across power cuts | three cuts (`--power-cut`): in the first save, inside a record, between two saves; read off the screen: the store opens fresh after the first and OK after the others, sees the torn slots, counts the boots, keeps its settings and counter; the write guard refuses a probe below the area; every write inside the area |
| T10 | the cost of each kind of access and branch, at 48 and 200 MHz | read off the screen: 45 rows against the device's, each within 0.07 cycles or within the wider margin of a known difference |
| T11 | read rates of both storage devices by command size | read off the screen: 256 sectors per command within 1 % of the device, smaller commands at most 12 % slower and never quicker than the plain transfer (the device's driver slept in whole steps; later ones wake with the transfer's end) |
| T12 | how often the inputs wake the CPU | read off the screen: 2 002 / 202 task switches per second in the two modes as on the device (4 042 / 442 from MUNIX 0347766 on, which sleeps through each ADC conversion; no device run yet); a turn of 12 detents each way, none lost |
| T13 | the display service (full frames by DMA) against direct drawing | read off the screen: 60 fps in both modes, longest flush 4 685 µs (device 4 685 and, in an earlier version, 4 867; the check accepts 4 600 to 4 900), the CPU time each mode leaves as on the device |
| T14 | core A's clock at 200, 100, 50 and 200 MHz while music plays | the tone plays on throughout; read off the screen: the free time follows the clock |
| T15 | the power manager: screen off after 15 s, back with Power | the picture goes dark and comes back; the tone plays on |
| T16 | JPEG covers from files, MP3 and FLAC tags | read off the screen: seven covers decoded at the device's sizes and scales, two kinds refused, times within 12 % of the device's (3-11 % shorter, with a newer build than the one the device ran). The check makes the pictures and needs Pillow |
| T17, T18, T19, T23 | the fonts, the UI's screens, its navigation, the UI as an app | the screens are drawn after each key, no reset, no hardware warning |
| T20 | what the Bluetooth module sends by itself | the page comes up with all four rates. What the emulator's stand-in for the module sends is not checked |
| T21 | the UI's two ways of redrawing, timed | read off the screen: the table is complete. On the device the mean drawing times are 2-5 % longer than here, the flush times within about 1 %, the pixels per step equal |
| T22 | measurements for tuning this emulator | read off the screen: the first pages are complete, no hardware warning but the known one for the 176.4 kHz clock |
| M13A | the player as a read-only USB disk | the built-in PC finds and reads both disks, again after the cable was out; read off the screen: the controller's identification, FIFO and configuration registers as the device showed them |
| Player preset | MUNIX's first complete player | the recording: a file whose pitch rises every half second plays in order; paused, reset by the input script and started again it goes on at the same place; after a power cut an older player stays silent, one from MUNIX 0c29d6c on plays again by itself from the place it saved last (this sequence has not been run on a device yet) |
| Player preset, failing card | how the player copes with a bad card (from MUNIX 15d1559 on) | the recording: the rising file plays in order through three missing blocks and a card that is silent for 0.1 s, with at most 1.5 s of silence; the folder screen is back after the card falls silent, or is pulled, as a folder opens. The faults come from the [input script](../guide/headless.md); how a real card behaves then is not measured |

T14, T15, T17, T18, T20, T22 and T23 have no recorded run on a player yet, and T19's has no times. Their checks show that the
images work in the emulator, not that their timing is the player's.

Checks marked "read off the screen" read the text MUNIX draws with `tests/screentext.py`: the emulator's frame is
pixel-exact, so each character is matched against MUNIX's own 5×7 font (loaded from the MUNIX checkout) exactly.

The M8 checks compare every sample of the 441 Hz test tone with the one a period earlier (100 frames at 44.1 kHz):
one dropped, repeated or changed sample anywhere in the 60 s, including the two file joins, fails the check.

The M7C check caught a 0.6 ms burst of tone right after an audio power-up in an earlier M7C build (the DAC returns
unmuted from its power cut and the image re-applied the mute a moment too late); MUNIX moved the mute earlier.
