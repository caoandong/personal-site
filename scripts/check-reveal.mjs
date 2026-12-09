// Checks that the entrance reveal can never leave content hidden or blurred.
//
//   node scripts/check-reveal.mjs [base URL]    (defaults to http://127.0.0.1:3000/)
//
// The reveal must stay decoration, never a gate. On the home page, the writing index and every
// post linked from it, each revealed element ([data-animate-stagger] > *) must:
//   - be fully visible in its own style, so a reveal that is cancelled, replaced or never plays
//     leaves it readable
//   - leave nothing behind once revealed (no forwards fill, no lingering opacity or transform)
//   - animate only properties browsers run on the compositor, so a busy main thread cannot freeze
//     it mid-reveal (filter: blur() runs on the main thread in Chrome)
//   - finish within LAST_END_MS
//   - play the same with JavaScript off, so hydration cannot re-time a reveal already playing
// Reveal containers must not nest, and reduced motion must turn the reveal off.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = new URL(process.argv[2] || 'http://127.0.0.1:3000/')
const REVEAL = '[data-animate-stagger] > *'
const LAST_END_MS = 1000
const COMPOSITED = new Set(['opacity', 'transform', 'translate', 'scale', 'rotate'])

function inspectReveal(selector) {
  const describe = (el) => {
    const label = el.tagName.toLowerCase() + ' "' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '"'
    const animations = el.getAnimations().map((animation) => {
      const timing = animation.effect.getTiming()
      const computed = animation.effect.getComputedTiming()
      const properties = new Set()
      for (const frame of animation.effect.getKeyframes()) {
        for (const key of Object.keys(frame)) {
          if (!['offset', 'computedOffset', 'easing', 'composite'].includes(key)) properties.add(key)
        }
      }
      return {
        name: animation.animationName || animation.id || '(unnamed)',
        playState: animation.playState,
        fill: timing.fill,
        delay: timing.delay,
        duration: timing.duration,
        endTime: computed.endTime,
        properties: [...properties],
      }
    })
    const shown = getComputedStyle(el)
    const settled = { opacity: shown.opacity, filter: shown.filter, transform: shown.transform }
    return { el, label, animations, settled }
  }
  const targets = [...document.querySelectorAll(selector)].map(describe)
  // Cancel every reveal to read each element's own style, the state shown if a reveal never plays.
  for (const target of targets) {
    for (const animation of target.el.getAnimations()) animation.cancel()
    const own = getComputedStyle(target.el)
    target.own = { opacity: own.opacity, filter: own.filter, transform: own.transform }
    delete target.el
  }
  return {
    containers: document.querySelectorAll('[data-animate-stagger]').length,
    nested: document.querySelectorAll('[data-animate-stagger] [data-animate-stagger]').length,
    targets,
  }
}

async function load(context, path) {
  const page = await context.newPage()
  const response = await page.goto(new URL(path, base).href, { waitUntil: 'load' })
  assert.equal(response?.status(), 200, `${path} returned ${response?.status()}`)
  // Poll from Node until every reveal has played; waitForFunction needs page JavaScript, which
  // one of the contexts turns off. Reveals end within LAST_END_MS, so the wait is generous.
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    const playing = await page.evaluate(
      (selector) => [...document.querySelectorAll(selector)].some((el) => el.getAnimations().some((a) => a.playState !== 'finished')),
      REVEAL,
    )
    if (!playing) break
    await page.waitForTimeout(100)
  }
  return page
}

const timingOf = (target) => target.animations.map((a) => `${a.name} ${a.delay}+${a.duration}ms ${a.fill}`).join(', ') || 'none'

const browser = await chromium.launch({ channel: 'chrome' })
const problems = []
try {
  const scripted = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const unscripted = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false })
  const reduced = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })

  const index = await load(scripted, '/writing')
  const posts = await index.$$eval('a[href^="/writing/"]', (links) => [...new Set(links.map((a) => new URL(a.href).pathname))])
  await index.close()
  assert.ok(posts.length > 0, 'The writing index links to no posts')
  const paths = ['/', '/writing', ...posts]

  for (const path of paths) {
    const report = (message) => problems.push(`${path}: ${message}`)

    const page = await load(scripted, path)
    const live = await page.evaluate(inspectReveal, REVEAL)
    await page.close()

    if (live.containers === 0 || live.targets.length === 0) report('no reveal container found, so nothing here was checked')
    if (live.nested > 0) report(`${live.nested} reveal container(s) nested inside another; content would sit behind two reveals`)

    for (const target of live.targets) {
      const where = `${target.label}:`
      if (target.own.opacity !== '1' || target.own.filter !== 'none') {
        report(`${where} hidden by its own style (opacity ${target.own.opacity}, filter ${target.own.filter}); it stays hidden whenever the reveal does not finish`)
      }
      for (const key of ['opacity', 'filter', 'transform']) {
        if (target.settled[key] !== target.own[key]) {
          report(`${where} ${key} is ${target.settled[key]} after the reveal instead of its own ${target.own[key]}; the animation's end state lingers`)
        }
      }
      for (const animation of target.animations) {
        if (animation.playState !== 'finished') report(`${where} ${animation.name} is still ${animation.playState} after load`)
        if (animation.fill !== 'backwards' && animation.fill !== 'none') {
          report(`${where} ${animation.name} uses fill "${animation.fill}"; use backwards so nothing is held after the reveal ends`)
        }
        if (!(animation.endTime <= LAST_END_MS)) report(`${where} ${animation.name} ends at ${animation.endTime}ms, later than ${LAST_END_MS}ms`)
        const offThread = animation.properties.filter((property) => !COMPOSITED.has(property))
        if (offThread.length > 0) {
          report(`${where} ${animation.name} animates ${offThread.join(', ')}, which pins it to the main thread; animate only opacity and transform`)
        }
      }
    }

    const staticPage = await load(unscripted, path)
    const withoutScript = await staticPage.evaluate(inspectReveal, REVEAL)
    await staticPage.close()
    if (withoutScript.targets.length !== live.targets.length) {
      report(`${withoutScript.targets.length} revealed elements without JavaScript, ${live.targets.length} with it`)
    } else {
      live.targets.forEach((target, i) => {
        const before = timingOf(withoutScript.targets[i])
        const after = timingOf(target)
        if (before !== after) report(`${target.label}: reveal is "${before}" from the server but "${after}" after hydration; scripts must not re-time it`)
      })
    }

    const calmPage = await load(reduced, path)
    const calm = await calmPage.evaluate(inspectReveal, REVEAL)
    await calmPage.close()
    for (const target of calm.targets) {
      if (target.animations.length > 0) report(`${target.label}: still animates (${timingOf(target)}) with reduced motion`)
    }

    console.log(`${path}: ${live.targets.length} revealed elements checked`)
  }
} finally {
  await browser.close()
}

assert.deepEqual(problems, [], `Entrance reveal problems:\n  ${problems.join('\n  ')}`)
console.log('Entrance reveal is safe on every page')
