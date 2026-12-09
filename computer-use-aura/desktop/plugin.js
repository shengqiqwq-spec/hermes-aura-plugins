import { host } from '@hermes/plugin-sdk'

const PLUGIN_ID = 'computer-use-aura'
const STYLE_ID = `${PLUGIN_ID}-style`
const ROOT_ID = `${PLUGIN_ID}-root`
const COMPUTER_TOOLS = new Set(['computer_use', 'computer-use'])

const CSS = `
#${ROOT_ID} {
  /* Cyberpunk fixed palette: cyan / electric purple / cobalt + magenta accent. */
  --cua-cyan: #00f0ff;
  --cua-purple: #7a2bff;
  --cua-blue: #2b6bff;
  --cua-magenta: #ff2bd6;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;
  opacity: 0;
  transition: opacity 200ms ease;
  will-change: opacity;
}
#${ROOT_ID}[data-active="true"] { opacity: 1; }

/* Whole-frame flowing light. Four rails, each a four-stop cyberpunk gradient
   that slides along its edge; a second, wider and dimmer rail sits just
   outside it as a bloom. Rails are kept slim (3px) so the frame reads as a
   light line with a halo rather than a thick painted border.
   Only background-position + opacity animate -> compositor does the work. */
#${ROOT_ID} .cua-rail {
  position: absolute;
  pointer-events: none;
  will-change: background-position;
}
/* --- main light --- */
#${ROOT_ID} .cua-rail-top,
#${ROOT_ID} .cua-rail-bottom {
  left: 0; right: 0; height: 3px;
  background-image: linear-gradient(90deg,
    var(--cua-cyan) 0%,
    var(--cua-purple) 25%,
    var(--cua-blue) 50%,
    var(--cua-magenta) 75%,
    var(--cua-cyan) 100%);
  background-size: 300% 100%;
  background-repeat: repeat-x;
  animation: cua-flow-x 3.8s linear infinite;
}
#${ROOT_ID} .cua-rail-top { top: 0; }
#${ROOT_ID} .cua-rail-bottom { bottom: 0; animation-direction: reverse; }
#${ROOT_ID} .cua-rail-left,
#${ROOT_ID} .cua-rail-right {
  top: 0; bottom: 0; width: 3px;
  background-image: linear-gradient(180deg,
    var(--cua-purple) 0%,
    var(--cua-cyan) 25%,
    var(--cua-magenta) 50%,
    var(--cua-blue) 75%,
    var(--cua-purple) 100%);
  background-size: 100% 300%;
  background-repeat: repeat-y;
  animation: cua-flow-y 3.8s linear infinite;
}
#${ROOT_ID} .cua-rail-left { left: 0; }
#${ROOT_ID} .cua-rail-right { right: 0; animation-direction: reverse; }

/* --- bloom: a wider, dimmer copy of the same gradient pushed outward --- */
#${ROOT_ID} .cua-bloom-top,
#${ROOT_ID} .cua-bloom-bottom {
  left: 0; right: 0; height: 12px;
  opacity: .42;
  filter: blur(4px);
  background-image: linear-gradient(90deg,
    var(--cua-cyan) 0%,
    var(--cua-purple) 25%,
    var(--cua-blue) 50%,
    var(--cua-magenta) 75%,
    var(--cua-cyan) 100%);
  background-size: 300% 100%;
  background-repeat: repeat-x;
  animation: cua-flow-x 3.8s linear infinite;
}
#${ROOT_ID} .cua-bloom-top { top: 0; }
#${ROOT_ID} .cua-bloom-bottom { bottom: 0; animation-direction: reverse; }
#${ROOT_ID} .cua-bloom-left,
#${ROOT_ID} .cua-bloom-right {
  top: 0; bottom: 0; width: 12px;
  opacity: .42;
  filter: blur(4px);
  background-image: linear-gradient(180deg,
    var(--cua-purple) 0%,
    var(--cua-cyan) 25%,
    var(--cua-magenta) 50%,
    var(--cua-blue) 75%,
    var(--cua-purple) 100%);
  background-size: 100% 300%;
  background-repeat: repeat-y;
  animation: cua-flow-y 3.8s linear infinite;
}
#${ROOT_ID} .cua-bloom-left { left: 0; }
#${ROOT_ID} .cua-bloom-right { right: 0; animation-direction: reverse; }

@keyframes cua-flow-x {
  from { background-position: 0% 0; }
  to   { background-position: -300% 0; }
}
@keyframes cua-flow-y {
  from { background-position: 0 0%; }
  to   { background-position: 0 -300%; }
}

/* Cursor halo — no crosshair, no reticle. A soft ring of light that hugs the
   pointer, carrying the same cyberpunk gradient that runs along the frame.
   Cheap: the sweep animates background-position only. */
#${ROOT_ID} .cua-cursor {
  position: absolute;
  width: 46px;
  height: 46px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  padding: 2.5px;
  pointer-events: none;
  opacity: 0;
  transition: width 120ms ease, height 120ms ease, opacity 140ms ease;
  /* ring = gradient painted, then masked down to the border band */
  background: linear-gradient(135deg,
    var(--cua-cyan) 0%,
    var(--cua-purple) 30%,
    var(--cua-magenta) 55%,
    var(--cua-blue) 80%,
    var(--cua-cyan) 100%);
  background-size: 300% 300%;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  filter:
    drop-shadow(0 0 3px var(--cua-cyan))
    drop-shadow(0 0 9px var(--cua-purple))
    drop-shadow(0 0 18px var(--cua-blue));
  animation: cua-cursor-sweep 2.4s linear infinite;
  will-change: background-position;
}
#${ROOT_ID}[data-active="true"] .cua-cursor { opacity: 1; }
#${ROOT_ID} .cua-cursor[data-down="true"] {
  width: 34px;
  height: 34px;
}
/* Inner glow pad so the pointer itself sits inside a pool of light. */
#${ROOT_ID} .cua-cursor::after {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  background: radial-gradient(circle,
    transparent 55%,
    color-mix(in srgb, var(--cua-purple) 30%, transparent) 82%,
    transparent 100%);
  pointer-events: none;
  -webkit-mask: none;
  mask: none;
}
@keyframes cua-cursor-sweep {
  from { background-position: 0% 0%; }
  to   { background-position: 300% 300%; }
}
#${ROOT_ID} .cua-trail {
  position: absolute;
  width: 6px;
  height: 6px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: var(--cua-cyan);
  box-shadow: 0 0 8px var(--cua-cyan), 0 0 18px var(--cua-purple);
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  #${ROOT_ID} .cua-side-top,
  #${ROOT_ID} .cua-side-bottom,
  #${ROOT_ID} .cua-side-left,
  #${ROOT_ID} .cua-side-right { animation-duration: 14s; }
  #${ROOT_ID} .cua-cursor { animation-duration: 12s; }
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

function sessionIdOf(event) {
  if (typeof event?.session_id === 'string' && event.session_id) return event.session_id
  const payload = payloadOf(event)
  if (typeof payload?.session_id === 'string' && payload.session_id) return payload.session_id
  const focused = host.state?.focusedSessionId?.get?.()
  return typeof focused === 'string' && focused ? focused : null
}

export default {
  id: PLUGIN_ID,
  name: 'Computer Use Aura',
  description: 'Cyan flowing border plus crosshair cursor while computer_use runs.',
  defaultEnabled: true,
  register(ctx) {
    const activeSessions = new Set()
    let mounted = false

    // ---- DOM overlay (appended to <body>: a titlebar Slot is a 40px-tall
    //      clipped container, so position:fixed inside it cannot reach the
    //      window edges. The plugin owns this node and removes it on dispose.)
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    const root = document.createElement('div')
    root.id = ROOT_ID
    root.setAttribute('data-active', 'false')
    root.setAttribute('aria-hidden', 'true')

    // bloom first so the crisp rail paints on top of it
    for (const side of ['top', 'bottom', 'left', 'right']) {
      const bloom = document.createElement('div')
      bloom.className = `cua-rail cua-bloom-${side}`
      root.appendChild(bloom)
    }
    for (const side of ['top', 'bottom', 'left', 'right']) {
      const rail = document.createElement('div')
      rail.className = `cua-rail cua-rail-${side}`
      root.appendChild(rail)
    }

    const cursor = document.createElement('div')
    cursor.className = 'cua-cursor'
    cursor.setAttribute('data-down', 'false')
    cursor.style.left = '-300px'
    cursor.style.top = '-300px'
    root.appendChild(cursor)

    const trailNodes = []
    for (let i = 0; i < 6; i += 1) {
      const dot = document.createElement('div')
      dot.className = 'cua-trail'
      dot.style.opacity = '0'
      root.appendChild(dot)
      trailNodes.push(dot)
    }

    document.body.appendChild(root)
    mounted = true

    // ---- cursor tracking (state on the DOM node, no React involved)
    let seq = 0
    const trail = []

    const move = event => {
      const x = event.clientX
      const y = event.clientY
      cursor.style.left = `${x}px`
      cursor.style.top = `${y}px`
      cursor.setAttribute('data-down', event.buttons ? 'true' : 'false')

      seq += 1
      trail.unshift({ x, y })
      if (trail.length > trailNodes.length) trail.pop()
      trailNodes.forEach((dot, index) => {
        const point = trail[index]
        if (!point) {
          dot.style.opacity = '0'
          return
        }
        dot.style.left = `${point.x}px`
        dot.style.top = `${point.y}px`
        dot.style.opacity = String(Math.max(0.06, 0.4 - index * 0.06))
      })
    }
    const down = () => cursor.setAttribute('data-down', 'true')
    const up = () => cursor.setAttribute('data-down', 'false')

    ctx.addEventListener(window, 'pointermove', move, true)
    ctx.addEventListener(window, 'pointerdown', down, true)
    ctx.addEventListener(window, 'pointerup', up, true)

    // ---- visibility driven by gateway events
    const render = () => {
      // Any live computer_use session lights the aura. Matching the event's
      // session_id against focusedSessionId proved unreliable (runtime vs
      // stored ids), and a missed match meant the overlay never turned on.
      const active = activeSessions.size > 0
      root.setAttribute('data-active', active ? 'true' : 'false')
      root.dataset.sessions = String(activeSessions.size)
      // Shared channel with hermes-busy-aura: that plugin yields while this
      // one is on screen, so the two borders never stack.
      document.body.dataset.cuaActive = active ? '1' : '0'
      window.dispatchEvent(new Event('hermes-cua-active'))
    }

    const onTool = event => {
      if (!isComputerUse(event)) return
      // session_id is frequently absent on these frames; never let that stop
      // the overlay from lighting up (the old guard skipped every event).
      const sessionId = sessionIdOf(event) || '__any__'
      if (event.type === 'tool.start') activeSessions.add(sessionId)
      else activeSessions.delete(sessionId)
      render()
    }

    ctx.onEvent('tool.start', onTool)
    ctx.onEvent('tool.complete', onTool)
    ctx.onEvent('tool.error', onTool)
    ctx.onEvent('message.complete', event => {
      const sessionId = sessionIdOf(event)
      if (sessionId) activeSessions.delete(sessionId)
      else activeSessions.clear()
      render()
    })

    ctx.onDispose(() => {
      if (mounted) {
        root.remove()
        mounted = false
      }
      document.getElementById(STYLE_ID)?.remove()
    })
  }
}
