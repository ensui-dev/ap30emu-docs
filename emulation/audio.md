# Audio

```mermaid
flowchart LR
  B[core B<br/>codec module] --> acc[accelerators]
  B --> ring[PCM in SRAM]
  ring --> dma[DMAC1] --> i2s[I2S1 FIFO]
  pll[ACODEC PLL / SoC PLL] --> div[CLKSEL3, CKR] --> i2s
  i2s --> dac[CS43198<br/>volume, mute] --> out[WAV file / window sound]
```

## Clocks and I2S1

The sample rate comes from the clock tree as on the chip: the ACODEC PLL (or the SoC PLL) through CLKSEL3 to MCLK,
then the I2S block's dividers to the bit and frame clocks. Five of the stock firmware's six rates come out exact; the
stock 176.4 kHz setting puts the PLL outside its range and the device measured it 0.68 % fast (177 606 Hz), so the
model runs it at that rate and reports a hardware warning.

I2S1's 32-word FIFO drains one word per channel slot. A DMA write to a full FIFO waits for the next slot (the request
handshake); a CPU write to a full FIFO is lost. When the FIFO runs dry while running the emulator plays silence and
counts an underrun. One that cuts off sound would be an audible gap on the device; one after silence (the firmware
stopping a stream after its fade-out) is not, and the end-of-run report tells them apart. After an underrun the output resumes
at the next left slot, as on the device (MUNIX T10): left and right never swap.

## The DAC

The CS43198 model follows the data sheet (DS1156F2): the control port protocol, every register's reset value
(with the unit's revision and filter values, measured), power-down with PDN_DONE when a volume or mute ramp in progress has ended (inferred from two measured runs), headphone
detect, sample-rate code checks, PCM volume (0.5 dB steps) and the per-channel mute bits, the full-scale setting
(2 or 1.41 Vrms). The supply is switched by GPIO2_2: unpowered, the DAC does not answer, and it comes back with its
reset values (measured). The output mute line, amplifier enable and source switch are board GPIOs (measured).

Volume and mute changes ramp as the data sheet describes for PCM_SZC = 2 (the reset value): in small steps at about
1 dB/ms. Measured with MUNIX T22 and built in since v0.5.0: 1 dB in 1 ms at 48, 88.2, 96 and 192 kHz, and in 1.09 ms at 44.1 kHz (up to v0.4.0 1.08 dB in 1 ms at every rate).
In T22 a player took three times as long at 176.4 kHz. That test image set I2S1's divider to 0 by mistake, so by the chip manual the DAC was sent
352.8 kHz while set to 176.4 kHz: probably the cause. The emulator warns about
such a mismatch (`dac-wrong-rate`) but keeps the normal ramp.

The ramp steps with the serial clock: when the player stops I2S1 in the middle of one, it stands still, and PDN_DONE
does not come until the clock runs again (seen on a device: never within 100 ms with the clock stopped, after 25 and
43 ms with it running). Once the clock is back, the rest of the ramp starts 35 ms later (measured once, MUNIX T22).

**Known difference:** in that last case the emulator reports PDN_DONE at the first poll, so a rate change is shorter
than on the device: about 107-110 ms instead of 145-157 ms with Aerogel. The missing time is mostly the 25-43 ms wait,
plus 4-11 ms elsewhere in the rate set-up. These figures are from v0.4.0. The 35 ms and the slower ramp at
44.1 kHz came later and explain part of the gap; the comparison hasn't been repeated yet.

PCM_SZC = 0 changes at once. So the first sound after power-up fades in from the reset volume (-60 dB), and a mute
fades out instead of cutting off.

Not modelled: the DAC's digital filters, Class H, the amplifier, and PCM_AMUTE, which mutes a channel after 8,192
samples in a row of a constant +1, 0 or -1.

Also not modelled: when USB power arrives, the player's output goes silent for about 4.5 seconds while the firmware
plays on (measured by ear with MUNIX T24: 4.53 to 4.59 s, reaction time included). The cause is not known. Here the
sound continues.

## The USB audio chip's level

Recordings count the CS43198's full scale of 2 Vrms as 1.0. The USB audio chip (ALC5686) gives 0.94 Vrms at full scale by
its data sheet, so USB audio comes out at 47 % of that, 6.6 dB quieter (since v0.4.0; v0.3.0 itself played it at 100 %). This is calculated, not
measured, and takes the headphone amplifier's gain to be the same for both. `--set sound.usb_level=100` changes it.

## Core B's accelerators

The official firmware's codecs run on core B and use three accelerators, modelled from their documented behaviour:

| Block | Used for | Model |
|---|---|---|
| IMDCT36 | MP3 | 36-point transform when the 18th input is stored, interrupt 1 µs later |
| SYNTH | MP3 | MPEG-1 subband synthesis with the standard 512-tap window (from the public-domain PDMP3 table), per-channel history |
| HIFIACC | FLAC, ALAC, APE | the prediction filters (APE: the NN filters of levels 2000-5000) in exact integer maths behind input and output FIFOs |

FLAC, ALAC and APE decode bit-exact: a noisy test signal comes out sample for sample identical as WAV, FLAC, ALAC and
APE (level 5000 across frame boundaries, and 24-bit level 4000 in the older file version 3970). The APE files come from a
small test encoder of our own (`tests/apeenc.c`), checked against ffmpeg's decoder. MP3 against a float reference
decoder: median 0.8 LSB, at most 5.6 LSB.

## Output

`--wav FILE` records the DAC output as 32-bit float stereo at the I2S rate (a new file per rate change); the window
plays it through SDL3. Recorded output is exact even when the emulator runs slower than real time.

`--i2s-wav FILE` (since v0.3.0) records one step earlier: the samples as the firmware sends them on I2S1, before the DAC's
volume, mute and ramps, bit for bit. Use it to measure an equaliser or to compare a decoder's output with the source file.
With the equaliser off, the official 1.8.3 plays a 16-bit or 24-bit WAV file bit for bit, and joins two FLAC tracks without a
missing or extra sample.
