import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface, Register } from 'claude-code'

import type { Context, Limit, Reading } from '../types'

const MINUTE = 60_000
const FIVE_HOURS = 5 * 60 * MINUTE
const STORE_KEY = 'reading-1'

const reading = atom({ plugin: 'usage-bar', key: 'reading' } as const, null)
const clock = atom({ plugin: 'usage-bar', key: 'now' } as const, 0)

// This chat's own, so it stays out of the store the sessions share.
const chat = atom({ plugin: 'usage-bar', key: 'context' } as const, null)

// After a /clear the engine still reports the old chat's last response as the
// context, until the new chat's first response: ignore it until then.
const cleared = atom({ plugin: 'usage-bar', key: 'cleared' } as const, false)

type Shown = { current: Reading | null; context: Context | null; now: number }

const LABELS: Record<string, string> = {
  five_hour: '5-hour',
  seven_day: 'Weekly',
  spend_limit: 'Spend',
}

const labelOf = (kind: string) => LABELS[kind] ?? kind.replaceAll('_', ' ')

const pad = (n: number) => String(n).padStart(2, '0')

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** "14:30" within a day from now, "Mon 09:00" further off. */
const clockTime = (at: number, now: number) => {
  const day = new Date(at)
  const time = `${pad(day.getHours())}:${pad(day.getMinutes())}`

  return at - now < 1440 * MINUTE ? time : `${DAYS[day.getDay()]} ${time}`
}

/** "3d 4h", "2h 10m" or "8m". */
const timeLeft = (ms: number) => {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes % 60}m`

  return `${minutes}m`
}

const colorOf = (percent: number) =>
  percent >= 90 ? 'error' : percent >= 70 ? 'warning' : 'success'

/** Keeps a fresh reading here and in the store, where other sessions see it. */
const keep = async ($: EngineInterface, limits: Limit[]) => {
  if (limits.length === 0) return

  const fresh: Reading = { at: await $.clock.now(), limits }
  await update($, reading, () => fresh)
  await $.store.set(STORE_KEY, fresh)
}

const keepContext = async ($: EngineInterface, context: Context) => {
  const { tokens, window, percent } = context
  await update($, chat, () => ({
    window,
    ...(tokens !== undefined && { tokens }),
    ...(percent !== undefined && { percent }),
  }))
}

/** Empties the context line, keeping the window, until the next response. */
const clearContext = async ($: EngineInterface) => {
  await update($, cleared, () => true)
  await update($, chat, old => (old === null ? null : { window: old.window }))
}

/** Moves the countdown on, and takes a newer reading from another session. */
const refresh = async ($: EngineInterface) => {
  const now = await $.clock.now()
  const stored = (await $.store.get(STORE_KEY)) as Reading | undefined
  await update($, clock, () => now)

  if (stored) {
    await update($, reading, mine =>
      mine === null || stored.at > mine.at ? stored : mine,
    )
  }
}

type Item = {
  label: string
  percent: number | null
  /** Shown in place of the bare percentage. */
  figure?: string
  details: string[]
  /** Colors the whole item, label included, in place of the percentage alone. */
  alert?: string
}

/** "950", "84k" or "1.2M"; rounded down, so it never runs ahead of a color. */
const short = (tokens: number) => {
  if (tokens < 1000) return String(tokens)
  if (tokens < 1_000_000) return `${Math.floor(tokens / 1000)}k`

  return `${Math.floor(tokens / 100_000) / 10}M`
}

/** Context is judged by its tokens, whatever the size of the window. */
const contextAlert = (tokens = 0) => {
  if (tokens >= 200_000) return '#ef4444'
  if (tokens >= 175_000) return '#f97316'
  if (tokens >= 150_000) return '#eab308'

  return undefined
}

const contextItem = ({ tokens, percent }: Context): Item => {
  const alert = contextAlert(tokens)

  return {
    label: 'Context',
    percent: percent ?? null,
    details: [],
    ...(tokens !== undefined && {
      figure: `${short(tokens)} (${percent ?? 0}%)`,
    }),
    ...(alert && { alert }),
  }
}

const limitItem = (limit: Limit, now: number): Item => {
  const label = labelOf(limit.kind)
  const percent = Math.round(limit.percentUsed)
  const resetsAt = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN

  if (Number.isNaN(resetsAt)) return { label, percent, details: [] }
  if (resetsAt <= now) return { label, percent: 0, details: ['has reset'] }

  const resets = `resets ${clockTime(resetsAt, now)} (${timeLeft(resetsAt - now)})`
  if (limit.kind !== 'five_hour') return { label, percent, details: [resets] }

  // Only the reset is reported; the window is five hours long, so it began then.
  const age = Math.max(0, now - (resetsAt - FIVE_HOURS))

  return { label, percent, details: [`started ${timeLeft(age)} ago`, resets] }
}

/** One line of text; where it is too narrow, whole items move to the next. */
const bar = (
  { Box, Text }: Pick<Elements['desktop'], 'Box' | 'Text'>,
  { current, context, now }: Shown,
) => {
  const items: Item[] = [
    ...(context ? [contextItem(context)] : []),
    ...(current?.limits ?? []).map(limit => limitItem(limit, now)),
  ]

  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap={3}>
      {items.map(({ label, percent, figure, details, alert }) => (
        <Box flexDirection="row" flexShrink={0} columnGap={1}>
          {alert ? (
            <Text color={alert}>{label}</Text>
          ) : (
            <Text dimColor>{label}</Text>
          )}
          {percent === null ? (
            <Text dimColor>–</Text>
          ) : (
            <Text weight="semibold" tabular color={alert ?? (label === 'Context' ? 'success' : colorOf(percent))}>
              {figure ?? `${percent}%`}
            </Text>
          )}
          {details.length > 0 && (
            <Text dimColor tabular>
              {details.join(' · ')}
            </Text>
          )}
        </Box>
      ))}
      {current === null && (
        <Text dimColor>Usage: shows after the first reply</Text>
      )}
    </Box>
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($)
    await keepContext($, (await $.session.usage()).context)
    // Only fills a gap: a session may hold figures older than the stored ones.
    if ((await read($, reading)) === null) {
      await keep($, (await $.session.usage()).rateLimits)
    }
    $.clock.every(MINUTE, () => void refresh($))

    return next(e)
  })

  // The context comes from here alone: pushed after each turn of this chat.
  on('session.measure', async ($, e, next) => {
    await keep($, e.rateLimits)
    if (e.changed.includes('context')) await update($, cleared, () => false)
    if (!(await read($, cleared))) await keepContext($, e.context)
    await refresh($)

    return next(e)
  })

  // A /clear starts an empty conversation in this process and fires no
  // session.start, so the old chat's context would stay on the line.
  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') await clearContext($)

    return next(e)
  })

  // A /clear raises this too, as `{ messages: [] }`; a resume, branch or
  // rewind swaps the conversation for one with rows: read it once bound.
  on('session.load', async ($, e, next) => {
    const isClear = e.id === undefined && e.messages?.length === 0
    const bound = await next(e)
    if (bound.skip !== undefined) return bound

    if (isClear) {
      await clearContext($)
    } else {
      await update($, cleared, () => false)
      await keepContext($, (await $.session.usage()).context)
    }
    await refresh($)

    return bound
  })

  // The desktop app draws its hint line under the prompt: the bar goes there,
  // with whatever the app itself had to say kept beneath it.
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)

    const shown = {
      current: await read($, reading),
      context: await read($, chat),
      now: await read($, clock),
    }
    const { Box, Text } = $.ui.resolve(e)
    const own = await next(e)

    return (
      <Box flexDirection="column">
        {bar({ Box, Text }, shown)}
        {e.props.hint !== '' && own}
      </Box>
    )
  })

  // Elsewhere the band above the prompt is the spot every surface has.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface === 'desktop' || e.props.hasSurvey) return next(e)

    const shown = {
      current: await read($, reading),
      context: await read($, chat),
      now: await read($, clock),
    }
    const { Box, Text } = $.ui.resolve(e)

    return bar({ Box, Text }, shown)
  })
}
