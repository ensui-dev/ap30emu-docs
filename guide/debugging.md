# Debugging with GDB

After v0.3.0. The emulator is a GDB server: breakpoints, watchpoints, single steps, registers and memory of both cores, without a debug
probe and without opening the player.

## Connect

```sh
ap30emu MY.IMG --gdb 1234 --gdb-wait        # or -s -S, as in QEMU
arm-none-eabi-gdb my.elf -ex 'target remote :1234'
```

`--gdb-wait` holds the player before its first instruction until you `continue`. Without it the player runs, and stops when GDB
connects. Both work with the window and with `--headless`. Use `arm-none-eabi-gdb`, `gdb-multiarch` (Debian, Ubuntu) or a `gdb` built for all
targets (Arch Linux); the ELF file is the one your build made, with `-g` for source lines.

| In GDB | What it does |
|---|---|
| `break main_entry`, `break *0x3050500` | stop there. The firmware's memory isn't changed, so it works in the boot ROM too, and the rest runs at full speed |
| `watch counter`, `rwatch`, `awatch` | stop after the instruction that changed, read or touched it, also for DMA |
| `next`, `step`, `stepi`, `finish`, `bt` | as usual; the backtrace goes through interrupts |
| `info threads`, `thread 2` | core A is thread 1, core B thread 2. For core B's names: `add-symbol-file coreb.elf` |
| `x/4wx 0x400b0000`, `set var *(int *)0x...=1` | memory and registers. A device's register is really read, with what that does: reading a FIFO takes a word out |
| Ctrl-C | stop now |
| `monitor info` | emulated time, what each core does |
| `monitor reset halt` | a system reset; core A stops before its first instruction. Then `maintenance flush register-cache` |
| `detach`, or quit GDB | the player runs on, without the breakpoints |
| `kill`, `monitor quit` | end the emulator |

## Stopping changes nothing

While the cores are stopped, emulated time stands still: timers, DMA, the card and the sound wait with them. The firmware can't tell, and
the run goes on exactly as it would have without the stop. A bug that depends on timing doesn't hide when you look at it. What you
change by hand, and registers you read, are the exception.

* Both cores stop together. The other one can be up to 250 ns ahead or behind, the longest slice a core runs by itself.
* A step moves one core by one instruction; the other one runs on in that time, as in hardware. An interrupt that is due is taken
  first, so a `stepi` can end in its handler. While GDB steps over a breakpoint on one core it takes it out for that one
  instruction, and the other core doesn't stop at it.
* A `BKPT` instruction stops in GDB and continues behind it. Without GDB it halts the core, or goes to the firmware's own handler.
* When a core locks up, GDB gets a `SIGSEGV` at that place.
* A computer attached with `--usbip` doesn't stop with the player, and may give up on it.

## Names in the log

Works without GDB too:

```sh
ap30emu MY.IMG --headless --until 10s --symbols my.elf --symbols coreb.elf --trace-pc my_irq --watch my_counter
```

```
coreA: watch 0x03004668 <my_counter>: 0x00000000 -> 0x00008564 by pc 0x0305120a <my_isr+0x12> lr 0x03051207 <my_isr+0xe>
```

* The file needs its symbol table, but no `-g`. `--trace-pc` and `--watch` take `NAME` and `NAME+OFFSET` as well as addresses.
* A function's name appears only while the memory holds that function's code, compared byte by byte. Overlays that share an address don't
  get each other's names, and a file from another build gives none: the log then says so at the end.
* A module linked at address 0 is looked for in memory once it is loaded. If you know where it goes, `--symbols module.elf@0x01000200` says it.
* With `--profile FILE` the log ends with the 15 busiest functions of each core. They are named from the memory at the end of the run, so
  code that was replaced before then counts as unknown.

## From an editor

Anything that connects to a GDB server should work. For VS Code with the Cortex-Debug extension (not tried yet):

```json
{
  "type": "cortex-debug", "request": "attach", "servertype": "external",
  "name": "ap30emu", "gdbTarget": "localhost:1234", "executable": "build/my.elf"
}
```

::: warning
Whoever can reach the port controls the emulated player. It listens on this computer only, unless you give another address
(`--gdb 0.0.0.0:1234`).
:::

## Without GDB

`--trace-pc`, `--watch`, `--trace-dev` and `--profile` write to the log or a file while the player runs: see [Headless runs](headless.md#debugging).
The core's own watchpoint unit, which the firmware can program, is described in [CPU and timing](../emulation/cpu_and_timing.md).
