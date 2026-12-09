import { host } from '@hermes/plugin-sdk'

/**
 * Hermes Busy Aura
 * -----------------
 * Paints a flowing border around the Hermes window while any conversation is
 * running a turn. Deliberately a DIFFERENT palette from computer-use-aura so
 * the two states never read the same:
 *
 *   busy (this plugin)  -> emerald / teal / lime    (cool green spectrum)
 *   computer_use        -> cyan / purple / magenta  (cyberpunk spectrum)
 *
 * Mutual exclusion: while a `computer_use` tool is live, this plug-in steps
 * aside completely (it watches the same gateway tool events and bails out),
 * so only one border is ever on screen.
 *
 * Scoped to the WINDOW, never the screen: the overlay is `position: fixed;
 * inset: 0`, which resolves to the renderer viewport — i.e. exactly the
 * window's content area. Resizing or maximising the window moves the border
 * with it, and nothing is drawn outside the app.
 */

const PLUGIN_ID = 'hermes-busy-aura'
const ROOT_ID = `${PLUGIN_ID}-root`
const STYLE_ID = `${PLUGIN_ID}-style`
const COMPUTER_TOOLS = new Set(['computer_use', 'computer-use'])

const CSS = `
#${ROOT_ID} {
  /* Cool green spectrum — green/teal/lime, distinct from the cyan-purple
     computer_use border. */
  --hb-emerald: #00ffa3;
  --hb-teal: #00e5c0;
  --hb-lime: #a3ff12;
  --hb-jade: #00ff6a;
  position: fixed;
  inset: 0;
  z-index: 2147482000;      /* under computer-use-aura (…3000) on purpose */
  pointer-events: none;
  opacity: 0;
  transition: opacity 260ms ease;
  will-change: opacity;
}
#${ROOT_ID}[data-active="true"] { opacity: 1; }

/* Two green fish chasing each other along the frame — same shape as the
   computer_use border, different palette so the two states never look alike. */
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
  background-size: 22% 100%;
  background-image: linear-gradient(90deg,
    transparent 0%,
    color-mix(in srgb, var(--hb-teal) 55%, transparent) 18%,
    var(--hb-jade) 55%,
    var(--hb-emerald) 82%,
    #ffffff 96%,
    transparent 100%);
  filter: drop-shadow(0 0 4px var(--hb-emerald)) drop-shadow(0 0 12px var(--hb-teal));
}
#${ROOT_ID} .hb-rail-top { top: 0; animation: hb-fish-x 9.6s linear infinite; }
#${ROOT_ID} .hb-rail-bottom { bottom: 0; animation: hb-fish-x 9.6s linear infinite reverse; animation-delay: -4.8s; }
#${ROOT_ID} .hb-rail-left,
#${ROOT_ID} .hb-rail-right {
  top: 0; bottom: 0; width: 2px;
  background-repeat: no-repeat;
  background-size: 100% 22%;
  background-image: linear-gradient(180deg,
    transparent 0%,
    color-mix(in srgb, var(--hb-lime) 55%, transparent) 18%,
    var(--hb-emerald) 55%,
    var(--hb-teal) 82%,
    #ffffff 96%,
    transparent 100%);
  filter: drop-shadow(0 0 4px var(--hb-emerald)) drop-shadow(0 0 12px var(--hb-lime));
}
#${ROOT_ID} .hb-rail-left { left: 0; animation: hb-fish-y 9.6s linear infinite; }
#${ROOT_ID} .hb-rail-right { right: 0; animation: hb-fish-y 9.6s linear infinite reverse; animation-delay: -4.8s; }
/* One cycle = go across AND come back. Top/left travel one way on the first
   half and reverse on the second, so the light enters from the top-left one
   lap and from the opposite corner the next — never the same diagonal twice
   in a row. Bottom/right run mirrored (animation-direction: reverse). */
@keyframes hb-fish-x {
  0%   { background-position: -25% 0; }
  50%  { background-position: 125% 0; }
  50.01% { background-position: 125% 0; }
  100% { background-position: -25% 0; }
}
@keyframes hb-fish-y {
  0%   { background-position: 0 -25%; }
  50%  { background-position: 0 125%; }
  50.01% { background-position: 0 125%; }
  100% { background-position: 0 -25%; }
}
@media (prefers-reduced-motion: reduce) {
  #${ROOT_ID} .hb-rail-top,
  #${ROOT_ID} .hb-rail-bottom,
  #${ROOT_ID} .hb-rail-left,
  #${ROOT_ID} .hb-rail-right { animation-duration: 16s; }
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
  description: 'Green flowing window border while any conversation is running.',
  defaultEnabled: true,

  register(ctx) {
    let mounted = false
    // Live computer_use sessions — while this is non-empty the busy border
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
