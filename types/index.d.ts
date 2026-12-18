export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

/** The limits as one session read them, and when (ms since the epoch). */
export type Reading = { at: number; limits: Limit[] }

/** How full this chat's context window is; no `tokens` before a reply. */
export type Context = { tokens?: number; window: number; percent?: number }

declare module 'claude-code' {
  interface PluginState {
    'usage-bar': {
      reading: Reading | null
      context: Context | null
      now: number
      /** True from a /clear until the new chat's first response. */
      cleared: boolean
    }
  }
}
