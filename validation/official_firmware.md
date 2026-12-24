# Official-firmware checks

`make check-official IMAGE=...` runs your own copy of an official image through first boot, second boot and
playback (see [Checks](../guide/checks.md) for the steps). Results on the four releases available:

| Check | V1.8.3 | V1.7.8 | 5.0.0 | July 0.0.0 |
|---|---|---|---|---|
| First boot formats the user volume | pass | pass | pass | pass |
| D-pad and A work | pass | pass | pass | pass |
| Second boot keeps the settings | pass | pass | pass | pass (no language list in this build) |
| Tone from microSD: 44.1 kHz, 440 / 660 Hz, -43 dB | pass | pass | pass | pass |
| The same tone from the internal storage, no card: FAT32, and FAT16 with 32 KiB clusters | pass | pass | pass | pass |
| FLAC and ALAC bit-exact against WAV | pass | pass | pass | pass |
| APE bit-exact against WAV (level 5000 over frames; 24-bit level 4000, version 3970) | pass | pass | pass | pass |
| MP3 frequency and level | pass | pass | pass | pass |
| Gapless FLAC → FLAC | pass | not in this release | not in this release | not in this release |
| No audible underrun | pass | pass | pass | pass |
| No hardware warning | pass | pass | pass | pass, except the known `sd-clock-too-fast` |

## How the checks avoid fooling themselves

* **Negative controls.** A check that passes the first time is run where it must fail: the gapless check forced onto
  V1.7.8 (which fades out and restarts at every track end) fails; the M7C silence check fails on the image with the
  mute leak; the APE checks run on a build without the APE filters (input passed through) fail.
* **Real signals.** FLAC, ALAC and APE are compared on a noisy three-tone signal, so the decoders' prediction filters
  (which run on the accelerator) are exercised at orders of 3 and above, not on a pure tone that bypasses them.
* **Off the grid.** The gapless check cuts the signal 2.5 s + 37 frames in, so the join does not fall on a FLAC block
  boundary.
* **No content kept.** The image is read from where you keep it; frames and audio stay in a temporary folder and are
  compared in memory.
