import { host } from '@hermes/plugin-sdk'

/**
 * Hermes Busy Aura
 * -----------------
 * Paints a flowing border around the Hermes window while any conversation is
 * running a turn. Deliberately a DIFFERENT look from computer-use-aura so the
 * two states never read the same:
 *
 *   busy (this plugin)  -> four fish-shaped rails running CLOCKWISE, body
 *                          colour palette-cycling blue -> purple -> red ->
 *                          orange -> yellow and back again
 *   computer_use        -> cyan / purple / magenta  (cyberpunk spectrum)
 *
 * Mutual exclusion: while a computer_use tool is live, this plug-in steps
 * aside completely (it watches the same gateway tool events and bails out),
 * so only one border is ever on screen.
 *
 * Scoped to the WINDOW, never the screen: the overlay is position: fixed;
 * inset: 0, which resolves to the renderer viewport - i.e. exactly the
 * window's content area. Resizing or maximising the window moves the border
 * with it, and nothing is drawn outside the app.
 */

const PLUGIN_ID = 'hermes-busy-aura'
const ROOT_ID = `${PLUGIN_ID}-root`
const STYLE_ID = `${PLUGIN_ID}-style`
const COMPUTER_TOOLS = new Set(['computer_use', 'computer-use'])

const CSS = `
/* Registered so the browser can interpolate it - an unregistered custom
   property is not animatable, it would snap colour to colour instead of
   ramping. inherits: true is what carries the live hue down to the rails. */
@property --hb-glow {
  syntax: '<color>';
  inherits: true;
  initial-value: #1631c8;
}

#${ROOT_ID} {
  /* Palette stops: deep blue -> purple -> red -> orange-yellow -> bright
     yellow. The --hb-glow keyframes walk them forward and then backward, so
     the light breathes through the whole ramp instead of snapping back. */
  --hb-blue: #1631c8;
  --hb-purple: #8a1fe0;
  --hb-red: #ec1b34;
  --hb-orange: #ff9a10;
  --hb-yellow: #ffe83c;
  position: fixed;
  inset: 0;
  z-index: 2147482000;      /* under computer-use-aura (3000) on purpose */
  pointer-events: none;
  opacity: 0;
  transition: opacity 260ms ease;
  will-change: opacity;
  animation: hb-palette 8s linear infinite;
}
#${ROOT_ID}[data-active="true"] { opacity: 1; }

/* Round trip: 0-50% walks blue -> purple -> red -> orange -> yellow,
   50-100% retraces the same stops backwards to blue. One cycle therefore
   starts and ends on the same colour, so the loop never jumps. */
@keyframes hb-palette {
  0%    { --hb-glow: #1631c8; }
  12.5% { --hb-glow: #8a1fe0; }
  25%   { --hb-glow: #ec1b34; }
  37.5% { --hb-glow: #ff9a10; }
  50%   { --hb-glow: #ffe83c; }
  62.5% { --hb-glow: #ff9a10; }
  75%   { --hb-glow: #ec1b34; }
  87.5% { --hb-glow: #8a1fe0; }
  100%  { --hb-glow: #1631c8; }
}

/* Four fish, one per window edge, all running the CLOCKWISE direction of the
   ring: top left->right, right top->bottom, bottom right->left, left
   bottom->top. Same duration and no delay, so the four heads stay aligned and
   the frame reads as one light circulating clockwise.
   Each fish keeps the shape it had before: whitish head at 96%, body in the
   live palette colour behind it, tail fading out to nothing. */
#${ROOT_ID} .hb-rail {
  position: absolute;
  pointer-events: none;
  overflow: hidden;
  will-change: background-position;
}
#${ROOT_ID} .hb-rail-top,
#${ROOT_ID} .hb-rail-bottom {
  left: 0; right: 0; height: 2px;
  background-repeat: no-repeat;
  background-size: 50% 100%;
  background-image: linear-gradient(90deg,
    transparent 0%,
    color-mix(in srgb, var(--hb-glow) 45%, transparent) 16%,
    var(--hb-glow) 55%,
    color-mix(in srgb, var(--hb-glow) 78%, #ffffff) 84%,
    #ffffff 96%,
    transparent 100%);
  filter: drop-shadow(0 0 4px var(--hb-glow)) drop-shadow(0 0 12px color-mix(in srgb, var(--hb-glow) 70%, transparent));
}
#${ROOT_ID} .hb-rail-top { top: 0; animation: hb-fish-x 6s linear infinite; }
#${ROOT_ID} .hb-rail-bottom { bottom: 0; animation: hb-fish-x 6s linear infinite reverse; }
/* Bottom and left rails carry a MIRRORED body: their gradient points the other
   way along the rail (270deg / 0deg), so the whitish head sits at the end the
   fish is travelling towards. Motion direction is unchanged -- only which end
   of the strip holds the head. */
#${ROOT_ID} .hb-rail-bottom {
  background-image: linear-gradient(270deg,
    transparent 0%,
    color-mix(in srgb, var(--hb-glow) 45%, transparent) 16%,
    var(--hb-glow) 55%,
    color-mix(in srgb, var(--hb-glow) 78%, #ffffff) 84%,
    #ffffff 96%,
    transparent 100%);
}
#${ROOT_ID} .hb-rail-left,
#${ROOT_ID} .hb-rail-right {
  top: 0; bottom: 0; width: 2px;
  background-repeat: no-repeat;
  background-size: 100% 50%;
  background-image: linear-gradient(180deg,
    transparent 0%,
    color-mix(in srgb, var(--hb-glow) 45%, transparent) 16%,
    var(--hb-glow) 55%,
    color-mix(in srgb, var(--hb-glow) 78%, #ffffff) 84%,
    #ffffff 96%,
    transparent 100%);
  filter: drop-shadow(0 0 4px var(--hb-glow)) drop-shadow(0 0 12px color-mix(in srgb, var(--hb-glow) 70%, transparent));
}
#${ROOT_ID} .hb-rail-left { left: 0; animation: hb-fish-y 6s linear infinite reverse; }
#${ROOT_ID} .hb-rail-right { right: 0; animation: hb-fish-y 6s linear infinite; }
#${ROOT_ID} .hb-rail-left {
  background-image: linear-gradient(0deg,
    transparent 0%,
    color-mix(in srgb, var(--hb-glow) 45%, transparent) 16%,
    var(--hb-glow) 55%,
    color-mix(in srgb, var(--hb-glow) 78%, #ffffff) 84%,
    #ffffff 96%,
    transparent 100%);
}

/* One-way sweep, no turnaround: the fish enters at one end of its own edge,
   crosses head-first and leaves at the other end, then re-enters. Which end it
   starts from is decided per rail by animation-direction above - that is what
   makes all four agree on clockwise. */
@keyframes hb-fish-x {
  from { background-position: -100% 0; }
  to   { background-position: 200% 0; }
}
@keyframes hb-fish-y {
  from { background-position: 0 -100%; }
  to   { background-position: 0 200%; }
}
@media (prefers-reduced-motion: reduce) {
  #${ROOT_ID} { animation-duration: 16s; }
  #${ROOT_ID} .hb-rail-top,
  #${ROOT_ID} .hb-rail-bottom,
  #${ROOT_ID} .hb-rail-left,
  #${ROOT_ID} .hb-rail-right { animation-duration: 10s; }
}
`

function payloadOf(event) {
  return event && typeof event.payload === 'object' && event.payload ? event.payload : {}
}

function isComputerUse(event) {
  const payload = payloadOf(event)
  const name = String(payload.name ?? payload.tool_name ?? '').toLowerCase()
  return COMPUTER_TOOLS.has(name)
}

export default {
  id: PLUGIN_ID,
  name: 'Hermes Busy Aura',
  description: 'Four fish-shaped rails circling the window clockwise while a conversation runs (blue-purple-red-orange-yellow cycle).',
  defaultEnabled: true,

  register(ctx) {
    let mounted = false
    // Live computer_use sessions - while this is non-empty the busy border
    // yields entirely (so the two glows never stack).
    const cuaSessions = new Set()

    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    const root = document.createElement('div')
    root.id = ROOT_ID
    root.setAttribute('data-active', 'false')
    root.setAttribute('aria-hidden', 'true')

    for (const side of ['top', 'bottom', 'left', 'right']) {
      const rail = document.createElement('div')
      rail.className = `hb-rail hb-rail-${side}`
      root.appendChild(rail)
    }

    document.body.appendChild(root)
    mounted = true

    // ---- visibility: any session busy AND no computer_use running
    const readBusy = () => {
      const map = host.state?.busyBySession?.get?.() || {}
      if (Object.values(map).some(Boolean)) return true
      // Fall back to the focused-chat flag (drafts have no session row).
      return Boolean(host.state?.busy?.get?.())
    }

    // computer-use-aura publishes its own visibility here, so this border can
    // yield to it without either plugin reaching into the other.
    const cuaActive = () => {
      if (cuaSessions.size > 0) return true
      return document.body?.dataset?.cuaActive === '1'
    }

    const render = () => {
      const busy = readBusy()
      const suppressed = cuaActive()
      const active = busy && !suppressed
      root.setAttribute('data-active', active ? 'true' : 'false')
      root.dataset.busy = busy ? '1' : '0'
      root.dataset.cua = suppressed ? '1' : '0'
    }

    // Poll the busy atoms: they are nanostores, and a 400 ms tick is far
    // cheaper than subscribing to every state transition (and it also covers
    // a turn that starts before this plugin finished registering).
    ctx.setInterval(render, 300)
    ctx.addEventListener(window, 'hermes-cua-active', render)

    const onTool = event => {
      if (!isComputerUse(event)) return
      const sessionId = typeof event?.session_id === 'string' && event.session_id ? event.session_id : '__any__'
      if (event.type === 'tool.start') cuaSessions.add(sessionId)
      else cuaSessions.delete(sessionId)
      render()
    }

    ctx.onEvent('tool.start', onTool)
    ctx.onEvent('tool.complete', onTool)
    ctx.onEvent('tool.error', onTool)
    ctx.onEvent('message.complete', () => {
      cuaSessions.clear()
      render()
    })

    render()

    ctx.onDispose(() => {
      mounted = false
      const live = document.getElementById(ROOT_ID)
      if (live && live.parentNode) live.parentNode.removeChild(live)
      const styleNode = document.getElementById(STYLE_ID)
      if (styleNode && styleNode.parentNode) styleNode.parentNode.removeChild(styleNode)
    })
  }
}
