# Chat List Shine

A soft metallic reflection that sweeps across the **conversation-list column**
of the Hermes Desktop window while any conversation is running a turn — a second
"working" tell that lives on the list itself instead of the window edge.

![screenshot](screenshot.jpg)

## What it does

- One diagonal specular streak (a wide wash + a narrow metal edge) travels across
  the pane, then repeats. `mix-blend-mode: screen`, so it lightens the glass
  without washing out row text.
- **Four directions**: ↘ top-left → bottom-right (default), ↙ top-right →
  bottom-left, → left → right, ↓ top → bottom.
- **Adjustable speed** (1.5–16 s per sweep) and **intensity** (0.10–1.80) in
  **Settings ▸ Plugins ▸ Chat List Shine** — applied live, stored per profile,
  never in the source.

## Strictly gated

A decoration that paints over the wrong surface is worse than none, so it draws
only when all of these hold:

1. a real **session row** exists (settings / agents / market sidebars never match);
2. the sidebar is **expanded** and passes `checkVisibility()`;
3. the pane is **not covered** — 15 hit-tests across the pane; under half
   reachable and the shine is dropped entirely;
4. it paints at **z-index 30**, under dialogs (z-50) and the floating pet (z-60),
   so anything the app raises covers it naturally.

It is also clipped to the pane ∩ viewport and pauses its animation when idle.

## Implementation notes

- Mounted as a body-level overlay sized to the pane's live `getBoundingClientRect`
  (300 ms poll + resize/scroll/visibility events), because the list itself is a
  React virtual list with drag reorder — styling it directly fights re-renders.
- Only `transform` is animated (compositor-only), so the list keeps scrolling at
  full rate.

## Install

```bash
hermes plugins install chat-list-shine      # once the catalog entry merges
```

Or grab `chat-list-shine-1.0.0.zip` from
[Releases](https://github.com/shengqiqwq-spec/hermes-aura-plugins/releases),
unzip into `$HERMES_HOME/plugins/`, then enable it in
**Settings ▸ Capabilities ▸ Plugins**.

## License

MIT
