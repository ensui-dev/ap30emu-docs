# Hardware warnings

When software does something that corrupts data, hangs or damages state on the real AP30, the emulator does what the
hardware would do where it can, and logs a `HARDWARE:` line. Each kind is counted and listed at the end of the run;
`--strict` stops at the first one (exit 3). The official firmware runs without any, except a few its own code
really causes (below).

The main kinds (the log names each with a short key, such as `vop-cmd-in-split-mode`):

| Area | Warnings |
|---|---|
| Clocks and memory | SRAM accessed above 150 MHz without its response cycles; a narrow write to a CRU register; an access to RAM the core cannot reach (gated or powered down); an access to a block whose bus clock is off (`clock-off-` and the block's name: a store is lost; since v0.3.0); the official firmware does that almost only to blocks it also holds in reset, which is a plain log line (the exception is below) |
| Clock changes | (since v0.5.0) the PLL changed while the system runs from it, or the system switched to it before it has locked (the TRM wants slow mode and the lock bit); a core's SysTick that still has the reload value for its old clock three periods after the change |
| Watchpoints | (since v0.4.0) a DWT register used with DEMCR.TRCENA off or written with less than a word; a comparator function that needs trace or trigger outputs, which the chip doesn't have; an address that is not a multiple of its range |
| Breakpoint unit | (since v0.4.0) a breakpoint reached while the DebugMonitor exception is off or can't interrupt; a comparator set to remap, which leads to addresses without memory; an FPB register written with less than a word |
| Timers, ADC | a timer's load value written while it runs; a timer enabled, or an ADC conversion started, with its clock off (it does not count, the conversion never ends) |
| VOP and panel | the VOP reconfigured with words still waiting in the FIFO, or read with words queued (corrupts the transfer); a command store in a split mode (sends an extra command cycle); LCD pins not muxed; the panel addressed before it is ready, a command cut short, pixel data in a format other than 16 bpp (not modelled) |
| DMA | registers written while a channel runs; a channel enabled while the controller is off; width or transfer-type mismatches; a transfer to RAM the controller cannot reach |
| Power | PD_HIGH turned off while core B runs; mailbox access with PD_HIGH off (loads give 0, stores are lost; [more](#a-hung-bus-and-the-watchdog)) |
| Mailbox | a doorbell with core B's clock gated (no status bit rises) |
| I2C | a START or data phase after a NAK without the block reset |
| I2S | TXCR / CKR changed while running (the TRM forbids it); a CPU write to a full FIFO (the word is lost); a DMA channel that writes without waiting for the I2S request while the DMA enable is off; starting without a clock or with the PLL unlocked |
| Audio PLL | outside its VCO range (the stock 176.4 kHz setting); used before it locks |
| DAC | the full-scale setting changed while the output is on (data sheet 7.5.1); (since v0.5.0) 100 ms of sound while its sample-rate setting differs from the rate I2S1 really sends (`dac-wrong-rate`): one of the two is wrong, and the music may play at the wrong speed |
| Storage | card clock above 50 MHz in high-speed mode or above 400 kHz during identification; a data command whose read / write bit disagrees with the card (no data moves); a command while data moves or with the card clock off; FIFO overrun or underrun; data timeout; bus width not matching the card; a write to the boot area (physical sectors below 0x2000: on a device it destroys the boot loader) |
| USB | a word written to a full transmit FIFO or read from an empty receive FIFO; a packet completed with the request queue full; a non-periodic IN endpoint with a TxFIFO number (shared FIFO operation needs 0); an OUT packet larger than the endpoint's maximum or the receive FIFO; a transfer size or packet count beyond the endpoint's 11-bit / 4-bit counters (2047 bytes, 15 packets: the controller keeps only the low bits); host mode forced; a narrow register write; a reboot to the boot loader's USB mode with the USB clocks gated or held in reset, or with the PHY's controls in the general register file away from their reset values (a software reset leaves the clock unit as it is, so the loader would find its USB dead: inferred); (after v0.5.0) connecting to a computer, or a reboot to the loader's USB mode, while the controller runs as a host (GRF_UOC_CON2 bit 3 at 0; measured, MUNIX T40) |
| Accelerators | IMDCT36 / SYNTH used while off; IMDCT36 without its output shift (saturates on the device); a HIFIACC filter below order 3 (wrong results on the device, from the Echo Mini study); HIFIACC FIFO overrun or reads from an empty FIFO; HIFIACC functions that are not modelled (FFT, MAC); an APE filter configuration that is none of levels 2000-5000 |

## A hung bus and the watchdog

An access to a memory without its clock can hang the bus for good, and with it the core. The emulator lets the watchdog end it, if the firmware
has started the watchdog:

| Access | On an AP30 |
|---|---|
| store to HIGHRAM with PD_HIGH on, core B's bus clock off | hangs, and the watchdog resets the player (measured, MUNIX M3) |
| HIGHRAM with PD_HIGH off | nothing hangs: a load gives 0, a store is lost (measured, MUNIX T35) |
| mailbox with PD_HIGH off | the same (a load measured, MUNIX T35; a store inferred) |
| a block without its bus clock | nothing hangs: a load gives the old value, a store is lost (measured for I2C0, MUNIX T22) |

**Correction:** up to v0.4.0 the emulator hung when core A used HIGHRAM or the mailbox with PD_HIGH off. That was an assumption, and the measurement refuted it.
`--no-power hang` brings the old behaviour back. Each of these accesses gives a hardware warning: on a player nobody would notice the mistake.

With `--bus-hang hold` (since v0.4.0) nothing but a reset from outside ends such a hang. On a player the watchdog did end the one hang that was measured,
so this is a stricter test than the hardware.

## From official firmware

| Release | Warning | Cause |
|---|---|---|
| all | `acodec-pll-vco-range` when playing at 176.4 kHz | the stock PLL setting for that rate is outside the TRM's VCO range; it runs 0.68 % fast on the device |
| V1.7.8, V1.8.3 | `dac-outfs-while-on` when High gain is chosen during playback | the firmware changes the DAC's full-scale setting (OUT_FS 11 to 01, a value the data sheet lists as reserved) with the headphone amp powered; the data sheet asks for the amp to be powered down first |
| V1.8.3 | `clock-off-saradc` when it switches itself off (since v0.3.0) | the firmware still reads and sets up the ADC in its last 2 seconds, after turning that block's clock off; no harm seen |
| July 0.0.0 build | `sd-clock-too-fast` | that build raises the microSD's 50 MHz high-speed clock request to 80 MHz (75 MHz at some PLL settings); later builds use 50 MHz |
