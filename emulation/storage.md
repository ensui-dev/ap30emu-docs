# Storage

## SD/MMC hosts and cards

Both DesignWare SD/MMC hosts are modelled from the TRM: registers, interrupt status, the 32-word FIFO with its
watermarks, PIO, DMA through DMAC1's hardware handshake (SD/MMC on request 12, EMMC on 13), and the card clock from
the CRU divider chain. The card clock stops while the FIFO is full (reads) or empty (writes), as on the chip.

Both cards use an SD 2.0 card model. The internal SD-NAND answers as measured on a device (MUNIX M6A): a
standard-capacity card with byte addressing (OCR 0x80FF8000, CCS 0), CSD structure 1.0, manufacturer 0xC8, product
"APPSD", SCR 02A50000; firmware that only handles block addressing would fail on it, as it would on the player. The
microSD is an SDHC card (block addressing). A
pause before each further block of a multi-block read is fitted to MUNIX M6B's measured DMA rates: 3.0 µs internal,
4.1 µs microSD. The emulated rates come out at 19 755 / 18 928 KB/s, the device's 19 756 / 18 929.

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
