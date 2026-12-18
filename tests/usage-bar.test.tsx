import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'usage-bar',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 9 },
    view: {},
  },
} as const

const HINT = {
  plugin: 'usage-bar',
  component: 'PromptHint',
  surface: 'desktop',
  props: { isDraft: false, isWorking: false, hint: 'engine hint' },
} as const

const MINUTE = 60_000
const HOUR = 60 * MINUTE
// Local times, so the wall clock shown is the same in every time zone.
const NOW = new Date(2026, 11, 17, 12, 20).getTime()
const iso = (at: number) => new Date(at).toISOString()
const LIMITS = [
  { kind: 'five_hour', percentUsed: 34.4, resetsAt: iso(NOW + 2 * HOUR + 10 * MINUTE) },
  { kind: 'seven_day', percentUsed: 92, resetsAt: iso(new Date(2026, 11, 21, 9, 0).getTime()) },
]
const EMPTY = { window: 200_000 }
const CONTEXT = { tokens: 84_200, window: 200_000, percent: 42 }
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('shows usage and resets on every surface, and counts down', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  let context: typeof EMPTY = EMPTY
  on('session.usage', () => ({ value: { startedAt: NOW, context, rateLimits: [] } }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.session.start(START)
  const empty = await $.ui.mount(HINT)
  expect(await empty.find({ type: 'Text', text: /^Usage: shows after the first reply$/ })).toBeDefined()
  expect(await empty.find({ type: 'Text', text: /^–$/ })).toBeDefined()
  await empty.unmount()

  context = CONTEXT
  await $.session.measure({ context: CONTEXT, rateLimits: LIMITS, changed: ['rateLimits'] })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount(surface === 'desktop' ? HINT : { ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /^84k \(42%\)$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^34%$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^started 2h 50m ago · resets 14:30 \(2h 10m\)$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^92%$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^resets Mon 09:00 \(3d 20h\)$/ })).toBeDefined()
    await ui.unmount()
  }

  await clock.advance(11 * MINUTE)
  const later = await $.ui.mount(HINT)
  expect(await later.find({ type: 'Text', text: /^started 3h 1m ago · resets 14:30 \(1h 59m\)$/ })).toBeDefined()
  await later.unmount()

  await clock.advance(2 * HOUR)
  const reset = await $.ui.mount(HINT)
  expect(await reset.find({ type: 'Text', text: /^0%$/ })).toBeDefined()
  expect(await reset.find({ type: 'Text', text: /^has reset$/ })).toBeDefined()
  await reset.unmount()
})

test('a new session starts with what another one read', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.store(on, { 'reading-1': { at: NOW - MINUTE, limits: LIMITS } })
  on('session.usage', () => ({ value: { startedAt: NOW, context: EMPTY, rateLimits: [] } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start(START)
  const ui = await $.ui.mount(HINT)
  expect(await ui.find({ type: 'Text', text: /^34%$/ })).toBeDefined()
  await ui.unmount()
})

test('desktop keeps the app\'s own hint and leaves the band above alone', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  const below = await $.ui.mount(HINT)
  expect(await below.find({ type: 'Text', text: /^engine$/ })).toBeDefined()
  expect(await below.find({ type: 'Text', text: /^Usage:/ })).toBeDefined()
  await below.unmount()

  const above = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await above.find({ type: 'Text', text: /^Usage:/ })).toBeUndefined()
  await above.unmount()
})

test('context turns yellow, orange and red by its tokens', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.store(on)
  let context = CONTEXT
  on('session.usage', () => ({ value: { startedAt: NOW, context, rateLimits: [] } }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  for (const [tokens, label, figure] of [
    [149_999, undefined, 'success'],
    [150_000, '#eab308', '#eab308'],
    [175_000, '#f97316', '#f97316'],
    [200_000, '#ef4444', '#ef4444'],
  ] as const) {
    context = { tokens, window: 1_000_000, percent: 95 }
    await $.session.measure({ context, rateLimits: [], changed: ['context'] })
    const ui = await $.ui.mount(HINT)
    expect((await ui.find({ type: 'Text', text: /^Context$/ }))?.props.color).toBe(label)
    expect((await ui.find({ type: 'Text', text: /^\d+k \(95%\)$/ }))?.props.color).toBe(figure)
    await ui.unmount()
  }
})

test('/clear empties the context at once and keeps the limits', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  let context: { tokens?: number; window: number; percent?: number } = CONTEXT
  on('session.usage', () => ({ value: { startedAt: NOW, context, rateLimits: [] } }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))

  await $.session.start(START)
  await $.session.measure({ context: CONTEXT, rateLimits: LIMITS, changed: ['rateLimits'] })

  // The engine goes on reporting the old chat's last response until a new one.
  await $.session.end({ reason: 'clear', sessionId: 'old', resume: { id: 'old' } } as never)

  const ui = await $.ui.mount(HINT)
  expect(await ui.find({ type: 'Text', text: /^84k/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /^–$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^34%$/ })).toBeDefined()
  await ui.unmount()

  // The countdown goes on in the new conversation.
  await clock.advance(11 * MINUTE)
  const later = await $.ui.mount(HINT)
  expect(await later.find({ type: 'Text', text: /^started 3h 1m ago · resets 14:30 \(1h 59m\)$/ })).toBeDefined()
  expect(await later.find({ type: 'Text', text: /^84k/ })).toBeUndefined()
  await later.unmount()

  // A rate-limit move alone still carries the stale context.
  await $.session.measure({ context: CONTEXT, rateLimits: LIMITS, changed: ['rateLimits'] })
  const moved = await $.ui.mount(HINT)
  expect(await moved.find({ type: 'Text', text: /^84k/ })).toBeUndefined()
  await moved.unmount()

  // The new chat's first response fills it in again.
  context = { tokens: 12_000, window: 200_000, percent: 6 }
  await $.session.measure({ context, rateLimits: LIMITS, changed: ['context'] })
  const fresh = await $.ui.mount(HINT)
  expect(await fresh.find({ type: 'Text', text: /^12k \(6%\)$/ })).toBeDefined()
  await fresh.unmount()
})
