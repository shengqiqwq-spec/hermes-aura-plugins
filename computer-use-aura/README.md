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

```bash
hermes plugins install computer-use-aura                 # once the catalog entry merges
```

Or download `computer-use-aura-1.0.0.zip` from
[Releases](https://github.com/shengqiqwq-spec/hermes-aura-plugins/releases) and
unzip it into `$HERMES_HOME/plugins/` (the folder inside the zip is already
named `computer-use-aura`).

Either way the desktop half ships **opt-in**: flip it on in
**Settings ▸ Capabilities ▸ Plugins**.

## Notes

- Desktop-only (`desktop/plugin.js`). No agent tools, no hooks, no environment
  variables.
- No network calls, no telemetry, and no writes outside the plugin's own storage.
- Animation only touches `background-position` / `opacity`, so it stays on the
  compositor and does not repaint the UI.

## License

MIT
