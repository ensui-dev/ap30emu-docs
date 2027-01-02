# How accurate is it?

**About 85 % of a real AP30, by our estimate. The plausible range is 80 to 91 %.** That is for the whole device: it behaves like the player in about
87 %, and takes as long as the player in about 83 %.

**These figures are judgements, not measurements.** They were made from the measurements and known gaps in these docs, and another
way of weighting gives another total. State: 2 January 2027, v0.6.0,
with what MUNIX T45 measured on the second core, a recording of USB transfers and new rules for memory accesses at 200 MHz.

About 74 % of the behaviour has been checked on a player. The rest comes from manuals, is inferred or is a guess. Counting only what is both right
and checked, it is about 65 %. Nearly all measurements come from one AP30, and the microSD times from one 512 GB card.

## What you can rely on

| You want to know | Rely on the emulator? |
|---|---|
| Does my firmware start, and do the screens look right? | yes, in everything we have tried |
| How long does my code take? | mostly: long calculations in MUNIX's programs agree within about 4 % (covers, T16; an app in its virtual machine, T47). Messages between the cores and starting the second one are up to 8 % off (M2, M3), and an older comparison with another firmware was up to 9 % off. [The figures](README.md#what-the-device-comparisons-say) |
| Is the digital sound right, without gaps? | yes, for the sound before it reaches the DAC |
| How fast is the card? | roughly: cards differ, and real ones vary more |
| How fast is USB? | roughly: reads from the internal storage take as long as on a player at one laptop, within 8 %. Other computers may differ |
| How does it sound on headphones, and how loud is it? | no |
| How long does the battery last? | no: the battery voltage stays the same, and the model that lets it fall (`--battery-model`) isn't measured |
| Does it work with my Bluetooth headphones? | no: a stand-in answers, and no Bluetooth sound is made |

Try anything that matters on a real player before you depend on it.

## By area

Best first. All figures are estimates in percent.

| Area | Overall | ± | Behaviour | Timing | Checked | Share |
|---|---|---|---|---|---|---|
| Display | **96** | 2 | 95 | 97 | 90 | 8 |
| Processor and memory | **96** | 2 | 97 | 94 | 90 | 18 |
| Sound, digital | **91** | 4 | 93 | 88 | 80 | 10 |
| Second core and DMA | **91** | 4 | 93 | 88 | 84 | 8 |
| Keys, wheel, jacks | **89** | 5 | 92 | 85 | 80 | 4 |
| Clocks and power control | **88** | 5 | 90 | 85 | 70 | 6 |
| Boot and restarts | **87** | 5 | 92 | 80 | 75 | 10 |
| Internal storage | **87** | 6 | 90 | 82 | 70 | 8 |
| microSD | **87** | 7 | 90 | 82 | 72 | 8 |
| USB | **74** | 8 | 72 | 78 | 58 | 9 |
| Bluetooth | **69** | 12 | 65 | 75 | 50 | 4 |
| Battery, charging, clock | **49** | 15 | 55 | 40 | 35 | 3 |
| Sound, analogue output | **44** | 15 | 40 | 50 | 25 | 4 |

*Overall* counts behaviour 60 % and timing 40 %, and *±* is its uncertainty. *Checked* is how much of the behaviour was compared with a player. *Share* is how
much of what a firmware does depends on that part. The total is the average of *Overall*, weighted by these shares, which are a choice too.

## What was compared, and what is missing

The names in brackets are MUNIX test images that ran on the player. Their pages, with the results, are in the
[MUNIX docs](https://munix.ensui.dev/docs/); which of them check the emulator is listed in [MUNIX checks](munix.md).

| Area | Compared with a player | Known gaps |
|---|---|---|
| Firmware as a whole | The official V1.8.3, MUNIX and Aerogel run. Six of seven JPEG covers take as long as on the player within 1 %, the smallest 3 % longer (T16). Core B starts 8 % faster here and restarts 6 % slower (M3). A third-party firmware decoded audio 3-9 % faster (December 2026, not repeated since). In V1.8.3's Snake the snake moves every 259.3 ms here and every 258.8 ms (± 0.7) on a player, filmed at level 0; the emulator's figure was written down before the film | why that decoding was faster; only one game at one level was compared, and its pace comes mostly from a waiting loop |
| Second core | the speed of its loops at four clock settings, and writes lost after a clock change (T45): 19 of 20 loop times agree | one loop is 40 ns too fast at 100 / 50 MHz; both cores reading the slow bus at once don't slow each other down here |
| Processor and memory | instruction and memory costs at 48, 100 and 200 MHz (T10, T22, T44, T46, T49) | at 200 MHz, a JPEG block takes 1.5 % (T44) and a FLAC frame 1.7 % (T46) less than on the player; in the memory bank the code runs from, a store before a branch is up to 2 cycles too quick; some idle loops take a cycle too long; an app in MUNIX's virtual machine (T47) runs 3 % too fast at 50 MHz and 4 % at 200 MHz; some interrupt sequences, by 2.5-4 cycles |
| Boot and restarts | 41 ms for the boot ROM after each reset (fitted); [what each kind of restart keeps](../emulation/cpu_and_timing.md#what-a-reset-keeps) (T39, T40) | the boot ROM's code isn't run, and the real loader's only [with `--loader`](../guide/boot_loader.md). The loader's USB mode lasts about 0.7 s longer here, for an unknown reason |
| Display | frame times within 0.1 %, refresh 59.95 Hz, tearing as filmed (M4, M4D, M4N) | how much the output stage holds beyond one entry |
| Internal storage | reads (T11), writes by length, and long pauses by place (T28) | the second part of a pause comes as one piece; small reads |
| microSD | reads at two card clocks (T38, T42), writes (T25) | times are fixed where a real card's vary; reads spread over the card are too fast; the [slower written places](../emulation/storage.md#reading-over-usb) are known from one card; other cards |
| Sound, digital | the sample rates (M7B); how fast volume and mute change (T22). FLAC, ALAC and APE come out bit for bit, compared with the source files and not with a player | changing the sample rate takes less time here (seen with v0.4.0, not repeated since) |
| Sound, analogue output | the DAC's supply, the mute line, and the switches for the amplifier and the source. Nothing of the sound itself: its full level comes from data sheets | the DAC's filters, the amplifier, and the 4.5 s of silence when USB power arrives (heard on the player with T24) |
| USB | registers, connecting to a computer, pulling the cable (M13A, T40); [reads of 4 to 120 KiB](../emulation/storage.md#reading-over-usb) | writes, the official firmware's rate and other computers weren't compared; host mode, resume, the timing of USB audio, parts of the USB audio chip |
| Bluetooth | the module's words and times, with one module and one speaker (T27, T37) | no Bluetooth sound; several devices; a device that isn't there |
| Battery, charging, clock | the charger's status and the USB power bits (M5, M13A) | the battery voltage doesn't change by default; `--battery-model` has rough figures |

More figures side by side: [What the device comparisons say](README.md#what-the-device-comparisons-say).

## How far can it get?

15 points are missing. The largest parts are USB (2.3), analogue sound (2.2), battery and charging (1.5), boot and restarts (1.3), and
Bluetooth (1.2), microSD and internal storage (1.1 each).

**The goal is above 98 %:** as close to a player as that player is to itself from one run to the next. That it can be reached is an estimate too. It won't be
100 %, because cards, batteries and players differ from one another.

Test images on the player can't get there alone. They don't see what leaves the player or what happens before any firmware runs: the analogue sound,
the USB bus, the battery's current, the first moments after switching on. Measuring from outside would fill those gaps:

| With | What it would settle |
|---|---|
| An audio interface on the 3.5 mm output, later on the 4.4 mm one | the DAC's filters, the output levels, the silence when USB power arrives, gaps when the sample rate changes |
| A multimeter and a USB power meter | the battery voltage against its charge, the charging current, the levels of pins |
| A 3.3 V serial adapter on the board's `TX` pad | the boot loader's own messages and their times |
| A logic analyser | I2C, I2S and serial traffic with exact times |
| An oscilloscope | clocks, the order of the supplies at power-on, how long a restart really takes |
| A USB analyser | the time of each USB packet: the recording shows whole transfers only |

None of this has been done for the emulator yet. How to measure without harming the player: [Test equipment](https://ap30.ensui.dev/testing/) in the AP30 docs. What else is
planned: [Roadmap](../project/roadmap.md#accuracy).
