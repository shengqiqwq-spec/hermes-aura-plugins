# Hermes Aura Plugins

Three companion desktop plugins that paint a light border around the Hermes Desktop
window to show what the agent is doing.

| Plugin | Shows when | Colour |
|---|---|---|
| [computer-use-aura](computer-use-aura) | the `computer_use` tool runs | cyan / electric purple / cobalt / magenta |
| [hermes-busy-aura](hermes-busy-aura) | any conversation is running a turn | blue → purple → red → orange → yellow round trip |
| [chat-list-shine](chat-list-shine) | any conversation is running a turn | silver specular streak across the conversation list |

The two **borders** are mutually exclusive: when `computer_use` is on screen the
busy border hides completely, so exactly one border is visible at a time.
`chat-list-shine` is independent — it lives inside the conversation list, not on
the window edge.

All three are window-scoped (they follow the Hermes window, never cover other
applications), vendor-free plain ESM, and make no network calls or telemetry.

## Install

**From the plugin catalog** (after the catalog entry merges):

```bash
hermes plugins install computer-use-aura
hermes plugins install hermes-busy-aura
```

**From a release archive** (works today): download the zip for the plugin you
want from [Releases](https://github.com/shengqiqwq-spec/hermes-aura-plugins/releases),
unzip it so you have a folder named after the plugin, and drop that folder into
`$HERMES_HOME/plugins/` — then enable it.

> This repo holds **two** plugins side by side, so it has no root `plugin.yaml`.
> `hermes plugins install <this-repo-url>` clones the whole repo as one package
> and will not find a plugin; use a catalog entry or a release archive instead.

Either way, the desktop half ships **opt-in**: flip it on in
**Settings ▸ Capabilities ▸ Plugins** after installing.

## License

MIT
