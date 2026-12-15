# chiaki-ng DMJ trigger

Fires Returnal's DMJ (Dash R1 → Melee Square → Jump L1) from one controller button while you play through [chiaki-ng](https://github.com/streetpea/chiaki-ng), the open-source PS Remote Play client, on a Mac.

**Tested 2026-12-14 and 2026-12-15** with a Victrix Pro BFG Reloaded (PS5 mode, wired) and chiaki-ng 1.10.1: reliable even through the stream. Since 2026-12-16 the timing copies DMJs recorded by hand; that version isn't tested yet.

## How it works

`dmj-trigger` watches your controller and, when you press the trigger button, sends chiaki-ng's default keyboard keys for R1, Square and L1 (`3`, `\`, `2`) to the app in front: Square 12 ms after R1, L1 32 ms after Square, and all three held until 600 ms after R1. That copies DMJs recorded by hand, and letting go before the dash's 1-second cooldown ends keeps your follow-up dash working. chiaki-ng merges keyboard and controller input, so you keep playing on the controller.

## Use it

1. Register chiaki-ng with your PS5 and leave its keyboard keys at the defaults (Settings › Keys, Keyboard as controller on).
2. Quit chiaki-ng, then double-click `start.command` (or run `./start.command 24` to start with a 24 ms melee → jump gap, or `./start.command 32 1200` to also hold all three for 1200 ms instead of 600).
3. Connect to the PS5 in chiaki-ng, then in the helper's window press **D-pad down** (trigger) and then **L3** (gap button) once so it learns them.
4. Keep chiaki-ng in front. **D-pad down** fires the DMJ; **L3** steps the melee → jump gap through 16 → 24 → 32 → 40 → 48 ms.

The first run builds the helper with `clang` (Xcode Command Line Tools) and macOS asks for **Accessibility** permission for the terminal app, which the helper needs to send keys.

## Record your own DMJs

`./start.command record` starts chiaki-ng with the helper in record mode. It sends nothing; it logs the R1, Square and L1 presses you make by hand for each DMJ, in milliseconds from the first press.

1. At the start, press R1, Square, L1 and L3 once each so it learns them.
2. Do a DMJ by hand. Within 4 seconds of letting go of the last button, rate it with L3: once perfect, twice good, three times mid, four times bad.
3. Each attempt prints when every press went down and up, plus the dash → melee and melee → jump gaps, and is added to `recordings/<date>.csv`.

The timings of the perfect attempts are what the macro should replay.

## Why the launcher sets SDL variables

- `SDL_JOYSTICK_HIDAPI_PS3=0` and `SDL_JOYSTICK_HIDAPI_PS4=0`: SDL3, inside chiaki-ng, keeps asking the BFG whether it is a PS3 or PS4 pad. The BFG never answers, each request blocks for seconds, and chiaki-ng's window lags and never uses the controller. With those checks off, SDL treats the BFG as a gamepad straight away.
- `SDL_AUDIO_DRIVER=dummy` only when macOS's audio service has stopped answering: otherwise chiaki-ng hangs at start waiting for it.

## Playing on the TV

To watch the PS5 on the TV and use the Mac only to relay the controller, with chiaki-ng's audio and video turned off and an optional direct cable to the PS5, see [TV-SETUP.md](TV-SETUP.md).

## Limits

- chiaki-ng has to be the app in front, because the keys go to the focused app.
- The trigger and gap buttons also reach the game, so pick ones your layout doesn't use.
- Remote Play adds stream lag to everything you see; the gaps between the three presses are what this tests.
- Keep the macro out of co-op, leaderboards and speedrun submissions.
