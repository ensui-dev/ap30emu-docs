# Storage

## SD/MMC hosts and cards

Both DesignWare SD/MMC hosts are modelled from the TRM: registers, interrupt status, the 32-word FIFO with its
watermarks, PIO, DMA through DMAC1's hardware handshake (SD/MMC on request 12, EMMC on 13), and the card clock from
the CRU divider chain. The card clock stops while the FIFO is full (reads) or empty (writes), as on the chip.

Both cards use an SD 2.0 card model. The internal SD-NAND answers as measured on a device (MUNIX M6A): a
standard-capacity card with byte addressing (OCR 0x80FF8000, CCS 0), CSD structure 1.0, manufacturer 0xC8, product
"APPSD", SCR 02A50000; firmware that only handles block addressing would fail on it, as it would on the player. The
microSD is an SDHC card (block addressing).

Read timing is fitted to measurements on a device. Each command waits an access time before its first block, then
the card pauses briefly before each further block:

| Card | Before the first block | Between blocks | Measured by |
|---|---|---|---|
| Internal SD-NAND | 100 µs | 3.15 µs | MUNIX M6A (single blocks), T11 (DMA rate) |
| microSD | 71 µs + 198 card clocks in high-speed mode, 226 µs + 198 in default speed, and more as below | 0.55 µs | MUNIX T38, T42 (single blocks), T11 (long reads) |

The microSD figures come from one 512 GB card; other cards differ. Three things make one of its read commands slower:

* **a part of the card not read lately**: 255 µs more for the first read in each 2 MiB. The card probably loads that part of its address
  table. It keeps the last two parts ready: reads at two places in turn stay quick, at three or more each one is slow (MUNIX T42). Up to v0.5.0 the
  emulator keeps four;
* **waking up**: 386 µs more when the card has had nothing to do for 4.5 ms. The limit lies between 4 and 5 ms (MUNIX T42). Up to v0.5.0: 365 µs after 5 ms;
* **coming too soon**: a read within 34 µs of the last data waits for the rest of that time. This is inferred: it explains why T38 needed 125 µs
  without a pause and 102 after 1 ms. Up to v0.5.0 every read takes the longer time.

MUNIX T38 on an AP30, one sector per command, median time of a read in µs at 50 MHz. 1 MiB further on, every second read is in a new part, so the
median lies between two values:

| Pause before the read | Next sector, AP30 | Emulator | 1 MiB further on, AP30 | Emulator |
|---|---|---|---|---|
| none | 125 | 126 | 254 | 254 |
| 1 ms | 102 | 103 | 230 | 230 |
| 10 ms | 490 | 489 | 619 | 616 |
| 1 s | 490 | 489 | 619 | 616 |

MUNIX T42 on the same AP30 and card, median of 200 reads in µs, at two card clocks. The times include the test's own work, which differs from T38's:

| Reads | 48 MHz, AP30 | Emulator | 24 MHz, AP30 | Emulator |
|---|---|---|---|---|
| after a pause of 0 to 4 ms | 120 to 122 | 119 | 142 to 143 | 144 |
| after a pause of 5 to 8 ms | 504 to 506 | 504 | 527 to 528 | 531 |
| at 1 or 2 places in turn | 120 | 119 | 143 | 144 |
| at 3 to 8 places in turn | 371 to 373 | 373 | 394 to 395 | 400 |

T42 also read 200 single sectors spread evenly over 64 MiB, at the card's start, in its middle and near its end. There the AP30 takes longer more often than
the emulator, most of all at the start (median 648 µs at 48 MHz). [Areas of this card are slower than others](#reading-over-usb), which may be why.

Eight sectors in one command take 278 µs on the AP30 and 276 µs here. Default speed has not been measured this way; its 155 µs more are the difference
between the speeds in the older MUNIX M6A. M6A and T11 read the same card near its beginning and were slower, about 0.73 ms for
one sector and 1 ms for eight, probably because of a slower area there.

A stopped read (CMD12) has no busy phase: the card has nothing to program. This was measured with MUNIX's app loader,
whose driver sleeps in 200 µs steps while a transfer runs, so the time of one short read shows any fixed cost around it.
On the player the loads took 672, 673, 883 and 1 091 µs; emulated, with the access time swept, they take 672, 674, 883
and 1 092 µs. The same loads show that a card's access time varies from read to read, by a few hundred µs. The emulator
uses one fixed time.

`--sd-read-latency US` replaces all of this by one time before the first block of every read.

MUNIX T11's DMA read rates at a 48 MHz core, device against emulator, in KiB/s. The emulator ran a later build of the
image, with the card set to one of its [slower areas](#reading-over-usb) (`--set storage.microsd.read_place=550us`):

| Sectors per command | Internal, device | Internal, emulated | microSD, device | microSD, emulated |
|---|---|---|---|---|
| 8 | 8 000 | 11 645 | 4 007 | 4 706 |
| 32 | 16 000 | 17 003 | 11 173 | 11 545 |
| 128 | 18 287 | 19 222 | 17 262 | 18 157 |
| 256 | 19 350 | 19 650 | 19 722 | 20 076 |
| 256, spinning | 19 696 | 19 694 | 19 940 | 20 119 |

The last row is the plain transfer rate. In the others the task sleeps while a transfer runs: in the device's build in
steps of 200 µs, so small reads landed on whole steps (the round 8 000 and 16 000); the later build wakes when the
transfer ends, so it is quicker. With the emulator's normal card times the microSD's small reads are much faster than
in T11, which needed about 0.6 ms more for every command. Not modelled: the card reads more slowly when PIO lets the FIFO fill and the host stops its
clock (MUNIX M6B: 8 523 KiB/s measured against 10 800 emulated).

A card clock above 50 MHz in high-speed mode is a hardware warning (the July 0.0.0 build runs the microSD at 75-80 MHz).

### Reading over USB

After v0.5.0. A laptop read from an AP30 with MUNIX over USB, and its own record of the transfers gave the times (2 January 2027, 150 reads of each size, one after another).
The emulator ran the same firmware with `--usb pc:read=4,16,64,120x40`. Time for the data of one read from the internal storage, in µs (median on the AP30, mean here):

| Size | AP30 | Emulator |
|---|---|---|
| 4 KiB | 570 | 594 |
| 16 KiB | 1 614 | 1 593 |
| 64 KiB | 5 151 | 4 806 |
| 120 KiB | 9 275 | 8 570 |

One time was fitted to this: a PC that got no packet asks again after 24 µs (`usb.pc_retry`). Before, it was 2 µs, and long reads took about 60 % of the
player's time. MUNIX M13A wasn't used for the fit and agrees: 31 µs on the AP30 and 34 here from a stored packet to the end of its transfer. Another computer may ask more or less often.

**What was once written is slower to read.** The same laptop read at ten places of the 512 GB card over the player's USB, and later all over the card in the laptop's own reader. Both show three levels
for a read command of 4 KiB:

| What lies there | Extra time, over USB | In the reader |
|---|---|---|
| never written (this card returns FF) | 0 | 0 |
| written, data or zeros; the three FLAC files tried are here | about 180 µs | about 190 µs |
| written, before the first cluster at 64 MiB: boot area and FAT | about 550 µs | about 560 µs |

Space freed by deleting stays at the middle level. The internal storage was equally fast everywhere. The emulator's card has the same levels since the version after v0.5.0:
`storage.microsd.read_written` (185 µs) and `storage.microsd.read_written_low` (370 µs more). Setting both to 0 gives a card that is fast everywhere. Three limits:

- All of it comes from one card. Whether the slowest level depends on the FAT or on the first 64 MiB can't be told apart on it; the emulator goes by the first cluster.
- In an image of a whole card, 4 KiB of nothing but 00 or FF count as never written.
- The extra time is added once per read command. In the reader, long single reads paid a little more than short ones.

`--set storage.microsd.read_place=550us` makes every read command slower, whatever lies there.

**Erasing** (CMD32, CMD33, CMD38; after v0.5.0) takes the contents away and makes the space as quick as if it had never been written. The second half is an assumption: no card was measured
yet. Erased sectors read as the SCR register says, 00 on the emulated microSD card and FF on the internal storage. How long a card stays busy erasing isn't measured either; here it is
always 20 µs, far less than a real card may take. If a part of a 64 KiB block that the firmware wrote is erased, it is empty but still counts as written. Deleting a file erases nothing.

The first recording read the card in its slowest area. With `read_place=550us`, a value from the ten places and not from that recording, the emulator takes as long (µs, as above):

| Size | AP30, slow area | Emulator |
|---|---|---|
| 4 KiB | 1 102 | 1 110 |
| 16 KiB | 2 539 | 2 580 |
| 64 KiB | 8 652 | 8 638 |
| 120 KiB | 15 857 | 15 716 |

## Writes and power cuts

Both hosts write as the chip does: CMD24 / CMD25 with the CMD register's read_write bit (bit 10) set, data from the TX
FIFO by PIO or DMA, ended by CMD12 or the host's auto stop. After the data the card programs: STATUS data_busy (bit 9)
stays set and CMD13 reports state prg with READY_FOR_DATA clear, then the card returns to tran and the host signals
data transfer over. A data command whose read_write bit disagrees with the card moves no data and ends with a data
timeout or a data CRC error (hardware warning `sd-cmd-direction`). The emulator
holds the card busy after a write command's last block, for the times below. It does not pause between the
blocks of a CMD25. A CMD12 or a controller reset does not end the programming.

CMD0 and switching the card's power off do end it, and the SD specification says that this may destroy the data
(Physical Layer Simplified Specification, section 4.3). Both are the hardware warning `sd-write-abort`, which names the
sectors (since v0.4.0). What the AP30's internal flash or a given card does with them has not been measured, so the data is kept by default. With
`--sd-write-abort lose` the sectors of that write command can't be read until they are written again. Use it to test
whether firmware waits for the end of a write before it restarts a card, and whether it copes if it didn't.

### Write times

Since v0.4.0 the defaults are measured ones; up to v0.3.0 both were 250 µs.

**microSD: 950 µs after each write command, and 26.2 ms for one in 5,000.** Fitted to MUNIX T25, one run with one 512 GB card. The
same image in the emulator, average time per write in µs (the image copies with the processor, about 46 µs a sector):

| Sectors per write | AP30, average (fastest) | Emulator |
|---|---|---|
| 1 | 1,729 (918) | 1,067 |
| 8 | 1,428 (1,051) | 1,438 |
| 32 | 2,100 (2,057) | 2,501 |
| 128 | 7,013 (6,922) | 6,894 (calculated) |
| 2 MiB in writes of 8 | 824 ms in all | 812 ms |

On the player the programming time doesn't grow with the size, so one value serves for all. Single sectors match the player's
fastest writes, not its average. The 26.2 ms is the longest of about 5,000 writes; how often such pauses come is a guess from that one.
Other cards differ.

**Internal flash: 395 µs after each write command, and 36 µs more for each sector** (since v0.5.0; v0.4.0 used 755 µs for any length).
Fitted to MUNIX T28, one run on one player. The transfer's own time is taken off:

| Sectors in one command | 1 | 8 | 32 | 128 |
|---|---|---|---|---|
| AP30 | 430 µs | 671 µs | 1,533 µs | 5,048 µs |
| 395 + 36 per sector | 431 µs | 683 µs | 1,547 µs | 5,003 µs |

The same flash sometimes pauses for 80 to 160 ms. In T28 that depended on where the writes went:

| Writes | Pauses over 10 ms, AP30 | of them over 80 ms, AP30 | over 80 ms, emulator |
|---|---|---|---|
| 512 of one sector, front to back | 1 | 0 | 0 |
| 512 of one sector, at 2 places in turn | 1 | 1 | 0 |
| 512 of one sector, at 5 places in turn | 37 | about 15 | 15 |
| 125 of 8 sectors, at 5 places in turn | 62 | about 21 | 20 |
| 512 of one sector, jumping about | 70 | about 14 | 15 |

The positions of the long pauses follow one rule: each block of 256 KiB collects the writes that don't go on where the last one in it ended,
and is tidied up after about 34 sectors of them (6 writes of 8 sectors). The emulator does the same. That the flash keeps such a log is inferred
from the pauses. A tidy-up costs 125 ms for the write that sets it off and 52 ms for the next one in that block; on the player the
second part is spread over several writes of 16 to 46 ms. A block written from its start on needs no tidying, which is assumed.

An earlier test, MUNIX M12b, timed single saves, each a CMD25 of two sectors, CMD12, and
reading them back, with the core at 48 MHz. They took 0.3 ms longer than the figures above explain:

| | AP30 | Emulator v0.4.0, default | `--internal-write-busy 755:94600:18` |
|---|---|---|---|
| fastest | 1.13-1.14 ms | 1.13 ms | 1.13 ms |
| longest | 94.6-95.3 ms | 1.2 ms | 95.0 ms |
| average | 5.3 ms over 100 saves, 6.2-6.5 ms over 200 to 1,370 | 1.13 ms | 5.8 ms over 100 saves |

The option's "every 18th write" describes these saves only and switches the rule above off. The official firmware makes about 3,400 small writes at its first start on an empty flash: with a
pause in every 18th that start would take 23 s, without 5 s.

### Slow writes for tests

`--sd-write-busy US[+PER][:LONG:EVERY[:SEED]]` and `--internal-write-busy` with the same values (in v0.3.0 only the latter, without PER and
SEED): US microseconds after a write command, PER more for each sector, and LONG instead for every EVERY-th command from the
start of the run. With SEED the long ones come at random, once in EVERY on average; the same seed repeats exactly.
In an input script `microsd write_pause 95ms` makes the next write take that long, once: for a pause at a chosen moment.

Use them to see what firmware does while a card is busy, without changing the firmware. As a check: MUNIX T33 writes to
the card beside a 192 kHz / 24 bit song and can add 95 ms to every 50th write itself. That gives 102 gaps in the sound; with the image's pauses
off and `--sd-write-busy 950:95950:50` there are 103. An SDXC card may be busy for up to 500 ms (SD Physical Layer specification,
4.6.2.2), so firmware should stand that too.

Written sectors go to the disk's overlay (see below). Three options help when testing what firmware writes:

| Option | What it does |
|---|---|
| `--write-log FILE` | one line per write command: emulated time, device (`internal` or `sd`), first physical sector, count |
| `--power-cut internal:N` / `sd:N` | the card loses power after N sectors of write data from the start of the run (`Nb`: N bytes); repeatable, up to 8 per device |
| `--power-cut-torn MODE` | what the sector in progress holds after a cut: `mix` (default: the bytes received over the old contents), `old`, or `ecc` (unreadable until written again) |

At a cut every completed sector has landed, the sector in progress is torn as `--power-cut-torn` says, and the rest of
the transfer is lost. The machine then powers on again within the same run: RAM cleared (or noise with
`--ram-init random`), the cards back to idle, the firmware booted anew, and the run goes on to `--until`. In `ecc` mode a read
that reaches a torn sector gets R1 bit 19 (ERROR), no data, and the host's data timeout (TMOUT). After a CMD17 the card
then takes the next command at once, also before that timeout (since v0.3.0); after a CMD18 it waits for CMD12. What the AP30's own
flash does after a failed CMD17 is not measured. The mark lasts across the power cycles of one run, not into the next
run. A real card's flash translation layer can also disturb other
sectors; that is not modelled.

MUNIX M12b, a settings store in the last MiB of the settings partition, runs under `make check` with three cuts: in
its first save, inside a record, and between two saves.

### What the official firmware writes

Inferred from emulation with `--write-log` (sectors relative to the settings partition, which starts at physical
0x20000), V1.8.3 and V1.7.8 alike, with a 5 000-track card:

| Sectors | When |
|---|---|
| 0x00000-0x0000F | every start-up, every settings change, after a library build |
| 0x00400-0x0040F | the e-book reader: reading position and bookmarks |
| 0x00800-0x0080F | first start-up only |
| 0x00C00-0x00C0F | after a library build, and on every "add to favourites" |
| 0x01400 onwards | library build: 4 sectors per track |
| 0x11400 onwards | library build: 1 sector per track |
| 0x41400, 0x43400, 0x53400-0x5376F, 0x54400 | library build: indexes and sort tables |

The highest sector written is 0x5441F; nothing at or above 0x5CE00. The first start-up also formats the user volume
(physical 0x84000 onwards).

## The internal flash

983 040 sectors, laid out as on the AP30
([hidizs-ap30-docs: IDB and flash layout](https://ap30.ensui.dev/formats/idb_and_flash_layout)):

| Area | Built by the emulator |
|---|---|
| Boot area (physical 0x0000-0x1FFF) | the tag sectors the firmware checks: IDB magic, `NANO` tag, system-zone size, loader version |
| FW1, FW2 | the image, in both slots (`--fw2-image FILE`: another one in FW2) |
| Settings partition | empty: the firmware starts from factory defaults |
| User volume | MBR + FAT32 (the emulator's own formatter), empty or holding a folder (`--internal-dir`, also as FAT16); the official firmware formats it again on its first start |

`--emmc FILE` replaces all of this with a raw dump of a real player.

## Disks in three layers

Every disk is a copy-on-write overlay over synthesized sectors over read-only file extents:

* **Read-only extents:** the image, a dump, a card image, or the files of a `--sd-dir` or `--internal-dir`
  folder, read on demand.
* **Synthesized:** layout sectors, file system structures and directories built at start-up.
* **Overlay:** whatever the firmware writes, in memory, or saved with `--persist` and checked against its base on
  the next load.

The backing files are opened read-only, so nothing a firmware does (its own updater included) can change them.

## The two firmware slots

At every start the emulator reads FW1 and FW2 from the internal flash and chooses as the
[AP30 documentation](https://ap30.ensui.dev/firmware/boot_loader) describes the boot loader. A firmware that writes a new
version into a slot therefore comes up in it after its reset, and after a power cut in the middle of the update the loader
starts what is still valid.

| At the start | What starts | Marker in PMU_SYS_REG3 |
|---|---|---|
| power-on, or no request | FW1; if it fails the checks, FW2 | `0x18DF` / `0x18CF` |
| `0x18CF` and a soft reset | FW2; if it isn't found or fails, FW1 | `0x18CF` / `0x18EF` |
| `0x18AF` or `0x18EF` and a soft reset | loader USB mode: the run ends | |

* The checks are the header and its copy, as on the player: other damage inside an image goes unnoticed. A sector that can't
  be read (`--power-cut-torn ecc`) counts as a failure.
* With a valid FW1 the loader looks for FW2 only in 16 places, 1 MiB apart, behind the size FW1's header states. If that is
  below `0xDFC000` (about 14 MiB), it doesn't find FW2. This comes from the loader's code and isn't tested on a player.
* That a watchdog reset keeps the marker, as a soft reset does, is an assumption. The input script's `power_cut` clears it.
* The loader's own time, about 1.5 s, isn't emulated.
* With `--emmc DUMP` the image from the command line starts, whatever the dump's slots hold.
