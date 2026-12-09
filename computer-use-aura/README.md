# Computer Use Aura

A cyberpunk light border for the **Hermes Desktop** window that appears while the
`computer_use` tool is running, so you can see at a glance that the agent is
driving your screen.

- **3px gradient rail** on all four window edges — cyan → electric purple →
  cobalt blue → magenta — sliding along each edge.
- **Soft bloom** just outside each rail so the frame glows instead of looking
  like a painted line.
- **Cursor halo**: a gradient ring hugs the pointer while the tool works. No
  crosshair, no reticle.
- **Window-scoped**, not screen-scoped: the overlay is `position: fixed; inset: 0`
  inside the renderer, so it follows the window when you resize or move it and
  never paints over other applications.
- **Mutually exclusive** with [Hermes Busy Aura](../hermes-busy-aura): this one
  publishes its visibility on `document.body.dataset.cuaActive`, so the green
  working border steps aside while this is on screen.

## Install

Install from the plugin catalog, then flip it on in **Settings ▸ Capabilities ▸
Plugins** — the desktop half ships opt-in.

## Notes

- Desktop-only (`desktop/plugin.js`). No agent tools, no hooks, no environment
  variables.
- No network calls, no telemetry, and no writes outside the plugin's own storage.
- Animation only touches `background-position` / `opacity`, so it stays on the
  compositor and does not repaint the UI.

## License

MIT
