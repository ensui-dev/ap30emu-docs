# Contributing to these docs

Corrections and additions are welcome, from a typo to a new page. You don't need a player, and for small changes you don't need to install anything.

* Conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Security problems: [SECURITY.md](SECURITY.md).
* The emulator itself has its own repository, with [its own page on contributing](https://github.com/ensui-dev/ap30emu/blob/main/CONTRIBUTING.md).

## What helps most

* A step that didn't work for you, or that you had to read three times. Open an issue and say where you got stuck.
* A command, option or figure that no longer matches the emulator.
* Guides for systems other than Linux, tried by you.
* A comparison with your own player, for [How accurate is it?](validation/accuracy.md) or the pages on [how the emulator works](emulation/README.md).

## A small change

Open the file on GitHub, choose the pencil, make the change and propose it. Tick *Sign off* if GitHub offers it, or add the line
`Signed-off-by: NAME <E-MAIL>` to the description of the commit.

## A larger change

Open an issue first if it's a new page or moves others. Then:

1. Fork the repository and make a branch. You need Node.js and Python 3.
2. `npm ci`, then `npm run docs:dev` shows the site on your computer.
3. Before you commit: `npm run docs:build`, then `python3 .vitepress/check_links.py`. Both have to end without an error.
4. `git commit -s` and open a pull request.

## How the pages are written

* For readers who don't know the project. Short sentences, plain words, the result first.
* Commands that can be copied as they are. Try each one.
* Say what version has it: "since v0.6.0" for what a release has, "after v0.6.0" for what is only on `main`.
* Every figure says where it comes from: *measured* (with the MUNIX test or how you did it), *fitted*, *inferred* or *assumed*. A gap is named, not left out.
* A step that writes to a real player says what can go wrong, and how to get back.

**Never in a page, an issue or a log:** firmware images, dumps, vendor code, serial numbers, card or chip IDs, Bluetooth addresses, names of people without their consent.

## Licence

By contributing you agree that your text is under CC BY 4.0, and tables, commands and configuration under CC0, as [LICENSE](https://github.com/ensui-dev/ap30emu-docs/blob/main/LICENSE) says.
Commits are signed off under the [Developer Certificate of Origin](https://developercertificate.org/).

What happens next: somebody reads it, asks or suggests changes, and merges it or says why not. This is done in spare time; after two weeks without an answer, a
reminder is welcome.
