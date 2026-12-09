# Hermes Busy Aura

A green light border for the **Hermes Desktop** window that appears whenever any
conversation is running a turn — a "working" indicator you can read from across
the room.

- **Two short trails** (emerald / teal / lime) chase the window frame.
- **Diagonal alternation**: one lap the light enters from the top-left and
  bottom-right, the next lap from the opposite diagonal, so it never looks like
  a fixed animation loop.
- **Window-scoped**, not screen-scoped: `position: fixed; inset: 0` inside the
  renderer, so it tracks the window and never covers other applications.
- **Yields to [Computer Use Aura](../computer-use-aura)**: while `computer_use`
  is on screen the green border hides completely, so only one border is ever
  visible.
- Reads the busy state through `host.state.busyBySession` (all sessions) with a
  300 ms poll, and clears on every `message.complete`.

## Install

```bash
hermes plugins install hermes-busy-aura                 # once the catalog entry merges
```

Or download `hermes-busy-aura-1.0.0.zip` from
[Releases](https://github.com/shengqiqwq-spec/hermes-aura-plugins/releases) and
unzip it into `$HERMES_HOME/plugins/` (the folder inside the zip is already
named `hermes-busy-aura`).

Either way the desktop half ships **opt-in**: flip it on in
**Settings ▸ Capabilities ▸ Plugins**.

## Notes

- Desktop-only (`desktop/plugin.js`). No agent tools, no hooks, no environment
  variables.
- No network calls, no telemetry, and no writes outside the plugin's own storage.
- Animation only touches `background-position` / `opacity` — compositor-only.

## License

MIT
