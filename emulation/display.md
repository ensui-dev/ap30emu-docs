# Display

## VOP and the i8080 bus

The VOP sends commands and pixels to the panel controller over an i8080-style bus through a FIFO. The model drains
the FIFO on timed beats: per byte `csrw + rwpw + rwcs + 3` hclk, plus 2 per FIFO entry. Fitted to MUNIX M4's eight
frame-time measurements, all within 0.1 % of the device. Byte and half-word orders follow the 2- and 4-phase modes.

The FIFO has 32 entries and asks a store to wait when only two are free, so at most 30 wait behind the one being
sent. DMA refills it a burst at a time when it has run down to the "almost empty" watermark, 0 unless the firmware
sets it (neither the stock firmware nor MUNIX does). The watermarks are the TRM's; the 30 is what a device's status
register showed after a long burst (MUNIX M4), and the depth follows from it. With this, nine DMA frame times from
4.6 to 40 ms, at 48 and 200 MHz, are within 2 µs of the device's (MUNIX M4D); none of them was used for a fit.

The VOP's hazards, measured on the device, are [hardware warnings](hardware_warnings.md): reconfiguring it with words
still waiting in the FIFO corrupts the transfer, a command store in a split mode sends an extra command cycle.

The entry already on the bus (its first bus cycle started) and the one queued right behind it finish as stored:
RAMWR, one data byte, then CON = two-phase sends both, as measured with MUNIX T10. Entries further back are dropped,
as whole queued bursts were in M4; how deep the output stage is beyond that one entry is not measured. Third-party
firmware that works on the device (Aerogel) depends on the command going out.

## Panel controller

320×240 GRAM with columns 24..319 visible (296×240 on the glass). The model covers the DCS commands the firmware and
MUNIX use: addressing (MADCTL: exchange first, then the row and column mirrors on physical rows and columns), window,
memory write, scrolling, inversion, idle, sleep in / out (GRAM kept in sleep), software reset.

## Scan-out and tearing

The real panel refreshes at **59.95 Hz** (16.69 ms, measured with MUNIX M4N) and scans along screen columns, right to
left. The glass holds a copy of each row taken when the scan reaches it, so a picture updated while the scan crosses
it shows a tear, as filmed on the device. The model does the same: rows are copied at the scan position, 50.7 µs
each, then blanking.

* Validated by MUNIX M4N: an update period close to the refresh period makes the tear drift across the screen; the
  emulated drift is 0.17 screen widths per second at 16.66 ms, the device's 0.19.
* `--no-tearing` shows GRAM directly; `--dump-every scan:PREFIX` writes the glass at the end of every pass.

## Backlight and overlays

The PWM duty sets the backlight (duty is the off time). The window can overlay the glass's rounded corners (F2) and
the measured outline with the 62 px layout circle (F3), to check how a design looks on the real glass.
