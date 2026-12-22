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
| Internal SD-NAND | 100 µs | 3.0 µs | MUNIX M6A (single blocks), M6B and T11 (DMA rates) |
| microSD | 650 µs + 198 card clocks in high-speed mode, 805 µs + 198 in default speed | 0.55 µs | MUNIX M6A (single blocks), T11 (rate by command size) |

The microSD figures come from one 512 GB card; other cards differ. `--sd-read-latency US` replaces its first-block
time. MUNIX T11's DMA read rates at a 48 MHz core, device against emulator, in KiB/s:

| Sectors per command | Internal, device | Internal, emulated | microSD, device | microSD, emulated |
|---|---|---|---|---|
| 8 | 8 000 | 8 000 | 4 007 | 4 001 |
| 32 | 16 000 | 16 004 | 11 173 | 10 668 |
| 128 | 18 287 | 18 581 | 17 262 | 17 459 |
| 256 | 19 350 | 19 526 | 19 722 | 19 531 |
| 256, spinning | 19 696 | 19 692 | 19 940 | 19 971 |

The image sleeps in short steps while each transfer runs, so the small reads land on whole steps (the round 8 000
and 16 000) on both. Not modelled: the card reads more slowly when PIO lets the FIFO fill and the host stops its
clock (MUNIX M6B: 8 523 KiB/s measured against 10 934 emulated).

A card clock above 50 MHz in high-speed mode is a hardware warning (the July 0.0.0 build runs the microSD at 75-80 MHz).

## The internal flash

983 040 sectors, laid out as on the AP30
([hidizs-ap30-docs: IDB and flash layout](https://ap30.ensui.dev/formats/idb_and_flash_layout)):

| Area | Built by the emulator |
|---|---|
| Boot area (physical 0x0000-0x1FFF) | the tag sectors the firmware checks: IDB magic, `NANO` tag, system-zone size, loader version |
| FW1, FW2 | the image, in both slots |
| Settings partition | empty: the firmware starts from factory defaults |
| User volume | MBR + FAT32 (the emulator's own formatter); the firmware formats it again on first boot |

`--emmc FILE` replaces all of this with a raw dump of a real player.

## Disks in three layers

Every disk is a copy-on-write overlay over synthesized sectors over read-only file extents:

* **Read-only extents:** the image, a dump, a card image, or the files of a `--sd-dir` folder, read on demand.
* **Synthesized:** layout sectors, FAT32 structures and directories built at start-up.
* **Overlay:** whatever the firmware writes, in memory, or saved with `--persist` and checked against its base on
  the next load.

The backing files are opened read-only, so nothing a firmware does (its own updater included) can change them.
