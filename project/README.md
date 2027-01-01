# Project

## Licences

* **Emulator:** MIT ([COPYING](https://github.com/ensui-dev/ap30emu/blob/main/COPYING)). MIT is compatible with
  GPL-2.0-only, so code can move into GPL projects such as MUNIX.
* **This documentation:** text CC BY 4.0, tables, command lines and snippets CC0 1.0 ([LICENSE](../LICENSE)).
* **Third-party data:** the MPEG-1 synthesis window table (512 numbers from the public-domain PDMP3); SDL3 (zlib) is
  linked by the window build only.

## Clean room

* Written from the RKNanoD TRM, component data sheets, the AP30 hardware specifications kept with
  [MUNIX](https://github.com/ensui-dev/munix), the public [AP30 documentation](https://ap30.ensui.dev), and
  measurements on a device.
* No vendor code, no SDK files, nothing taken from disassembled or decompiled firmware.
* No firmware, dumps, disk images, frame dumps or audio captures in either repository. Tests that need an official
  image take it as an argument, skip without it, and never print or store its content.

## Contributing

Issues and pull requests are welcome in the [code repository](https://github.com/ensui-dev/ap30emu) (see its
CONTRIBUTING.md) and in [this one](https://github.com/ensui-dev/ap30emu-docs). Commits are signed off under the
Developer Certificate of Origin. The [code of conduct](../CODE_OF_CONDUCT.md) applies to both.

## Related projects

* [MUNIX](https://munix.ensui.dev) ([code](https://github.com/ensui-dev/munix)): free firmware for the AP30; its test images are this emulator's
  hardware tests.
* [hidizs-ap30-docs](https://ap30.ensui.dev): open documentation of the AP30's hardware, firmware and recovery.
* [ap30-re-docs](https://ap30re.ensui.dev): how the AP30 was reverse engineered, and how to do it yourself.
* [Aerogel](https://github.com/mime-r/aerogel): third-party firmware for the AP30; it runs in the emulator.
* [echo-mini-newfw](https://github.com/iamcheyan/echo-mini-newfw): from-scratch firmware for the Snowsky Echo Mini,
  which uses the same SoC.
