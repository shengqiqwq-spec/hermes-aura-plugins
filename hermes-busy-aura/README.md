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

Install from the plugin catalog, then flip it on in **Settings ▸ Capabilities ▸
Plugins** — the desktop half ships opt-in.

## Notes

- Desktop-only (`desktop/plugin.js`). No agent tools, no hooks, no environment
  variables.
- No network calls, no telemetry, and no writes outside the plugin's own storage.
- Animation only touches `background-position` / `opacity` — compositor-only.

## License

MIT
