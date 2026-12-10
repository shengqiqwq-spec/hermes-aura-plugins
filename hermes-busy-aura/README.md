# Hermes Busy Aura

A light border for the **Hermes Desktop** window that appears whenever any
conversation is running a turn — a "working" indicator you can read from across
the room.

- **Four fish-shaped rails**, one per window edge, each **half the length of its
  edge**. The whitish head leads, the body behind it fades out to nothing.
- **Clockwise circulation**: top runs left→right, right top→bottom, bottom
  right→left, left bottom→top. All four share a period and a phase, so the frame
  reads as one light going round.
- **Round-trip colour ramp**: deep blue → purple → red → orange-yellow → bright
  yellow, then back down the same ramp to deep blue. The cycle is symmetric, so
  it never snaps.
- **Window-scoped**, not screen-scoped: `position: fixed; inset: 0` inside the
  renderer, so it tracks the window and never covers other applications.
- **Yields to [Computer Use Aura](../computer-use-aura)**: while `computer_use`
  is on screen the busy border hides completely, so only one border is ever
  visible.
- Reads the busy state through `host.state.busyBySession` (all sessions) with a
  300 ms poll, and clears on every `message.complete`.

## Timing

| What | Period |
|---|---|
| colour round trip | 8 s (4 s up the ramp, 4 s back down) |
| one fish crossing its edge | 6 s |

Both live in the CSS (`hb-palette` keyframes, `hb-fish-x` / `hb-fish-y`), so
retiming is a one-line change.

## Install

```bash
hermes plugins install hermes-busy-aura                 # once the catalog entry merges
```

Or download `hermes-busy-aura-1.1.0.zip` from
[Releases](https://github.com/shengqiqwq-spec/hermes-aura-plugins/releases) and
unzip it into `$HERMES_HOME/plugins/` (the folder inside the zip is already
named `hermes-busy-aura`).

Either way the desktop half ships **opt-in**: flip it on in
**Settings ▸ Capabilities ▸ Plugins**.

## Notes

- Desktop-only (`desktop/plugin.js`). No agent tools, no hooks, no environment
  variables.
- No network calls, no telemetry, and no writes outside the plugin's own storage.
- Movement animates `background-position` only; the colour ramp is a registered
  `@property` colour, so it interpolates instead of snapping. Falls back to the
  deep-blue stop on any engine without `@property` support.

## License

MIT
