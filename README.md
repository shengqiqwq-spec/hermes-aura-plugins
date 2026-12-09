# Hermes Aura Plugins

Two companion desktop plugins that paint a light border around the Hermes Desktop
window to show what the agent is doing.

| Plugin | Shows when | Colour |
|---|---|---|
| [computer-use-aura](computer-use-aura) | the `computer_use` tool runs | cyan / electric purple / cobalt / magenta |
| [hermes-busy-aura](hermes-busy-aura) | any conversation is running a turn | emerald / teal / lime |

They are **mutually exclusive**: when `computer_use` is on screen, the busy border
hides completely, so exactly one border is visible at a time.

Both are window-scoped (they follow the Hermes window, never cover other
applications), vendor-free plain ESM, and make no network calls or telemetry.

## Install

Install each from the Hermes plugin catalog, then enable it in
**Settings ▸ Capabilities ▸ Plugins**.

## License

MIT
