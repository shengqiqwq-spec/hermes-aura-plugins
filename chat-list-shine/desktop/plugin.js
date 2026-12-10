import { host } from '@hermes/plugin-sdk'
import { createElement as h, useState } from 'react'

/**
 * Chat List Shine
 * ---------------
 * While any conversation is running a turn, a light metallic reflection sweeps
 * across the conversation-list column (the middle pane of the Hermes window -
 * the rail of chats you pick from).
 *
 * Strictly gated, because a decoration that paints over the wrong surface is
 * worse than none at all:
 *   1. the pane must BE the conversation list - an actual session row has to
 *      exist (settings, agents, market and other sidebars never match);
 *   2. the sidebar must be expanded and actually on screen;
 *   3. the pane must not be covered - a grid of hit-tests drops the shine the
 *      moment a dialog, sheet or other surface sits on top of it;
 *   4. it paints at z-index 30, i.e. under dialogs (z-50), popovers (z-50) and
 *      the floating pet (z-60), so anything the app raises covers it naturally.
 *
 * Why an overlay instead of styling the pane: the list is React owned and
 * re-renders constantly (virtualised rows, drag reorder). This mounts one
 * pointer-events:none layer sized to the pane's live rect and animates
 * `transform` only - compositor-only, so the list keeps scrolling at full rate.
 *
 * Knobs live in Settings > Plugins > Chat List Shine (direction, speed,
 * intensity) and are stored per profile through ctx.storage.
 */

const PLUGIN_ID = 'chat-list-shine'
const ROOT_ID = `${PLUGIN_ID}-root`
const STYLE_ID = `${PLUGIN_ID}-style`
const CONFIG_KEY = 'config'

const DEFAULTS = { direction: 'tlbr', speed: 5.2, intensity: 0.8 }

const DIRECTIONS = {
  tlbr: { label: '\u2198  左上 \u2192 右下', anim: 'sh-tlbr', angle: '101deg' },
  trbl: { label: '\u2199  右上 \u2192 左下', anim: 'sh-trbl', angle: '79deg' },
  lr: { label: '\u2192  左 \u2192 右', anim: 'sh-lr', angle: '90deg' },
  tb: { label: '\u2193  上 \u2192 下', anim: 'sh-tb', angle: '0deg' }
}

// Only conversation-list anchors count. A bare `sidebar-content` is NOT good
// enough: settings, agents and market all render their own sidebar contents,
// and shining those was the bug.
const ANCHORS = [
  '[data-testid="virtual-session-list"]',
  '[data-slot="portal-session-cluster"]',
  '[data-slot="session-row-leading"]',
  '[data-slot="session-title"]'
]
const SURFACE = '[data-sidebar="sidebar"], [data-slot="sidebar-inner"], [data-slot="sidebar"], aside'
const SESSION_ROW = '[data-slot="session-title"], [data-slot="session-row-leading"], [data-testid="virtual-session-list"]'

const CSS = `
#${ROOT_ID} {
  position: fixed;
  z-index: 30;                  /* over the pane, under dialogs (50) / pet (60) */
  pointer-events: none;
  overflow: hidden;
  opacity: 0;
  transition: opacity 320ms ease;
  contain: strict;
  border-radius: var(--sh-radius, 12px);
  mix-blend-mode: screen;
  isolation: isolate;
}

#${ROOT_ID} .sh-band {
  position: absolute;
  inset: -70% -50%;
  will-change: transform;
  animation-duration: var(--sh-dur, 5.2s);
  animation-timing-function: cubic-bezier(.42, .5, .38, 1);
  animation-iteration-count: infinite;
  background-image: linear-gradient(var(--sh-angle, 101deg),
    rgba(255, 255, 255, 0) 38%,
    rgba(214, 231, 255, 0.030) 44%,
    rgba(255, 255, 255, 0.075) 49%,
    rgba(255, 255, 255, 0.030) 53%,
    rgba(214, 231, 255, 0) 60%);
}

/* the metal edge: one narrow, slightly brighter line riding the same wash */
#${ROOT_ID} .sh-band.hard {
  background-image: linear-gradient(var(--sh-angle, 101deg),
    rgba(255, 255, 255, 0) 47.4%,
    rgba(255, 255, 255, 0.075) 49.4%,
    rgba(255, 255, 255, 0.165) 50.2%,
    rgba(255, 255, 255, 0.045) 51.2%,
    rgba(255, 255, 255, 0) 53%);
  animation-delay: .10s;
}

/* Idle: stop the compositor work entirely, not just fade it out. */
#${ROOT_ID}[data-active="false"] .sh-band { animation-play-state: paused; }

@keyframes sh-tlbr {
  0%   { transform: translate3d(-62%, -8%, 0); }
  70%  { transform: translate3d(62%, 8%, 0); }
  100% { transform: translate3d(62%, 8%, 0); }
}
@keyframes sh-trbl {
  0%   { transform: translate3d(62%, -8%, 0); }
  70%  { transform: translate3d(-62%, 8%, 0); }
  100% { transform: translate3d(-62%, 8%, 0); }
}
@keyframes sh-lr {
  0%   { transform: translate3d(-62%, 0, 0); }
  70%  { transform: translate3d(62%, 0, 0); }
  100% { transform: translate3d(62%, 0, 0); }
}
@keyframes sh-tb {
  0%   { transform: translate3d(0, -62%, 0); }
  70%  { transform: translate3d(0, 62%, 0); }
  100% { transform: translate3d(0, 62%, 0); }
}

@media (prefers-reduced-motion: reduce) {
  #${ROOT_ID} .sh-band { animation-duration: 10s !important; }
}
`

export default {
  id: PLUGIN_ID,
  name: 'Chat List Shine',
  description: 'Soft metallic reflection sweeping across the conversation list while a turn runs.',
  defaultEnabled: true,

  register(ctx) {
    const readConfig = () => {
      const saved = ctx.storage.get(CONFIG_KEY, {}) || {}
      const dir = DIRECTIONS[saved.direction] ? saved.direction : DEFAULTS.direction
      const speed = Number(saved.speed)
      const intensity = Number(saved.intensity)
      return {
        direction: dir,
        speed: Number.isFinite(speed) ? Math.min(16, Math.max(1.5, speed)) : DEFAULTS.speed,
        intensity: Number.isFinite(intensity) ? Math.min(1.8, Math.max(0.1, intensity)) : DEFAULTS.intensity
      }
    }

    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    document.head.appendChild(style)

    const root = document.createElement('div')
    root.id = ROOT_ID
    root.setAttribute('aria-hidden', 'true')
    root.setAttribute('data-active', 'false')
    for (const kind of ['wash', 'hard']) {
      const band = document.createElement('div')
      band.className = `sh-band ${kind}`
      root.appendChild(band)
    }
    document.body.appendChild(root)

    let cfg = readConfig()

    const apply = next => {
      cfg = next
      const dir = DIRECTIONS[cfg.direction]
      root.style.setProperty('--sh-dur', `${cfg.speed}s`)
      root.style.setProperty('--sh-angle', dir.angle)
      for (const band of root.children) band.style.animationName = dir.anim
    }

    const readBusy = () => {
      const map = host.state?.busyBySession?.get?.() || {}
      if (Object.values(map).some(Boolean)) return true
      return Boolean(host.state?.busy?.get?.())
    }

    const hiddenByAncestor = node => {
      for (let el = node, depth = 0; el && depth < 6; el = el.parentElement, depth += 1) {
        if (el.dataset && el.dataset.state === 'collapsed') return true
        if (el.getAttribute && (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('inert'))) return true
      }
      return false
    }

    /** The conversation-list surface, or null when the app is not showing one. */
    const findPane = () => {
      for (const sel of ANCHORS) {
        const anchor = document.querySelector(sel)
        if (!anchor) continue
        // The anchor must be a live conversation row, not a stale node in a
        // detached/animating subtree.
        if (!anchor.getClientRects().length) continue
        const pane = anchor.closest(SURFACE)
        if (!pane) continue
        if (pane.getAttribute('data-state') === 'collapsed' || hiddenByAncestor(pane)) continue
        // And the pane must still OWN a session row (guards against a surface
        // that merely inherited the slot name).
        if (!pane.querySelector(SESSION_ROW)) continue
        const rect = pane.getBoundingClientRect()
        if (rect.width < 60 || rect.height < 80) continue
        if (pane.checkVisibility && !pane.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
        return { pane, rect }
      }
      return null
    }

    /** How much of the pane is still actually reachable by the pointer: 1 means
     *  nothing covers it, 0 means something opaque sits entirely on top. The
     *  overlay itself is pointer-events:none, so it never hits here. */
    const visibleFraction = (pane, rect) => {
      const xs = [0.18, 0.5, 0.82]
      const ys = [0.08, 0.3, 0.5, 0.72, 0.92]
      let total = 0
      let own = 0
      for (const fy of ys) {
        for (const fx of xs) {
          const x = rect.left + rect.width * fx
          const y = rect.top + rect.height * fy
          if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue
          total += 1
          const hit = document.elementFromPoint(x, y)
          if (!hit || pane.contains(hit)) own += 1
        }
      }
      return total === 0 ? 0 : own / total
    }

    const place = () => {
      const fresh = readConfig()
      if (fresh.direction !== cfg.direction || fresh.speed !== cfg.speed || fresh.intensity !== cfg.intensity) {
        apply(fresh)
      }

      const hide = () => {
        root.style.opacity = '0'
        root.setAttribute('data-active', 'false')
      }

      if (document.visibilityState !== 'visible' || !readBusy()) return hide()

      const found = findPane()
      if (!found) return hide()

      const { pane, rect } = found
      if (visibleFraction(pane, rect) < 0.5) return hide()

      // Clip to the viewport: a pane half scrolled off a small window must not
      // smear its shine over whatever is beside it.
      const left = Math.max(0, rect.left)
      const top = Math.max(0, rect.top)
      const right = Math.min(window.innerWidth, rect.right)
      const bottom = Math.min(window.innerHeight, rect.bottom)
      if (right - left < 40 || bottom - top < 60) return hide()

      root.style.left = `${left}px`
      root.style.top = `${top}px`
      root.style.width = `${right - left}px`
      root.style.height = `${bottom - top}px`
      const radius = getComputedStyle(pane).borderTopLeftRadius || '12px'
      root.style.setProperty('--sh-radius', radius)
      root.setAttribute('data-active', 'true')
      root.style.opacity = String(cfg.intensity)
    }

    ctx.setInterval(place, 300)
    ctx.addEventListener(window, 'resize', place)
    ctx.addEventListener(window, 'scroll', place, true)
    ctx.addEventListener(document, 'visibilitychange', place)

    // ---- Settings > Plugins > Chat List Shine ------------------------------
    const ShinePage = () => {
      const [state, setState] = useState(() => readConfig())

      const commit = patch => {
        const next = { ...readConfig(), ...patch }
        ctx.storage.set(CONFIG_KEY, next)
        apply(next)
        setState(next)
      }

      const row = (label, hint) =>
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' } },
          h('span', null, label),
          h('span', { style: { color: 'var(--muted-foreground, #9aa0ab)', fontVariantNumeric: 'tabular-nums' } }, hint)
        )

      return h(
        'div',
        { style: { maxWidth: '520px', color: 'var(--foreground, #e6e8ee)' } },
        h('h2', { style: { fontSize: '15px', fontWeight: 600, margin: '0 0 6px' } }, '反光扫过'),
        h(
          'p',
          { style: { fontSize: '12px', color: 'var(--muted-foreground, #9aa0ab)', margin: '0 0 22px', lineHeight: 1.6 } },
          '对话运行时扫过「对话选择栏」的那道金属反光。改动立即生效，不用重启。'
        ),
        h('div', { style: { fontSize: '12px', marginBottom: '8px' } }, '方向'),
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' } },
          ...Object.keys(DIRECTIONS).map(key =>
            h(
              'button',
              {
                key,
                type: 'button',
                onClick: () => commit({ direction: key }),
                style: {
                  fontSize: '12px',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  border: `1px solid ${state.direction === key ? 'var(--accent, #7c8cff)' : 'var(--border, #333842)'}`,
                  background:
                    state.direction === key
                      ? 'color-mix(in srgb, var(--accent, #7c8cff) 20%, transparent)'
                      : 'transparent',
                  color: 'var(--foreground, #e6e8ee)'
                }
              },
              DIRECTIONS[key].label
            )
          )
        ),
        h(
          'div',
          { style: { marginBottom: '20px' } },
          row('扫过速度', `${state.speed.toFixed(1)} s / 次`),
          h('input', {
            type: 'range',
            min: 1.5,
            max: 16,
            step: 0.2,
            value: state.speed,
            onChange: event => commit({ speed: Number(event.currentTarget.value) }),
            style: { width: '100%', accentColor: 'var(--accent, #7c8cff)' }
          })
        ),
        h(
          'div',
          { style: { marginBottom: '20px' } },
          row('反光强度', state.intensity.toFixed(2)),
          h('input', {
            type: 'range',
            min: 0.1,
            max: 1.8,
            step: 0.05,
            value: state.intensity,
            onChange: event => commit({ intensity: Number(event.currentTarget.value) }),
            style: { width: '100%', accentColor: 'var(--accent, #7c8cff)' }
          })
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: () => commit(DEFAULTS),
            style: {
              fontSize: '12px',
              padding: '6px 12px',
              borderRadius: '8px',
              cursor: 'pointer',
              border: '1px solid var(--border, #333842)',
              background: 'transparent',
              color: 'var(--muted-foreground, #9aa0ab)'
            }
          },
          '恢复默认'
        )
      )
    }

    ctx.registerSettingsPage({ id: 'shine', title: 'Chat List Shine', order: 60, render: () => h(ShinePage) })

    ctx.storage.set(CONFIG_KEY, readConfig())
    apply(cfg)
    place()

    ctx.onDispose(() => {
      const live = document.getElementById(ROOT_ID)
      if (live && live.parentNode) live.parentNode.removeChild(live)
      const styleNode = document.getElementById(STYLE_ID)
      if (styleNode && styleNode.parentNode) styleNode.parentNode.removeChild(styleNode)
    })
  }
}
