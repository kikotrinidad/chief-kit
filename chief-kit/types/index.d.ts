// chief-kit's session state.

export type ChiefKitBuilderStatus = 'running' | 'done' | 'stopped' | 'failed'

/** One subagent this session started. Token counts are summed over its steps. */
export type ChiefKitBuilder = {
  id: string
  /** The Agent call that started it. */
  toolUseId: string
  desc: string
  type: string
  model: string
  effort: string
  status: ChiefKitBuilderStatus
  startedAt: number
  endedAt: number
  lastAt: number
  tools: number
  lastTool: string
  lastDetail: string
  steps: number
  /** Context size of its latest step (input + cache read + cache write). */
  ctx: number
  /** Its model's context limit, assumed from the model id (1M with [1m], else 200k). Absent on older rows. */
  window?: number
  /** Tokens written to cache or sent fresh, summed. */
  fresh: number
  /** Tokens read from cache, summed. */
  cached: number
  out: number
  /** Estimated $ at list prices, summed over its steps on the model each step ran on. Absent on older rows. */
  costUsd?: number
  summary: string
  warnedStuck: boolean
  warnedBig: boolean
}

/** The session's own main thread. */
export type ChiefKitChief = {
  working: boolean
  ctx: number
  fresh: number
  cached: number
  out: number
  turnShell: number
  turnBrowser: number
  turnOther: number
  lastNote: string
}

/** This session's chief-kit settings, also kept in the store so a restart keeps them. */
export type ChiefKitMeta = {
  on: boolean
  label: string
  team: string
  /** Which pane sections are open (true) or folded (false); a section not listed uses its default. */
  sections?: Record<string, boolean>
  /** This session leads its team (/chief-kit lead), since when. The newest claim in a team wins. */
  lead?: boolean
  leadSince?: number
  /** The team's lead as this session last saw it, to say "No lead" once it is gone. */
  lastLead?: { id: string; label: string; seenAt: number }
  /** When this session last sent a message to another session, its first line, and commits made since. */
  reportedAt?: number
  report?: string
  unreported?: number
}

/** Another session's published status, read from its file. */
export type ChiefKitPeer = {
  id: string
  label: string
  cwd: string
  working: boolean
  updatedAt: number
  running: number
  done: number
  ctx: number
  /** Its context limit, for the % next to ctx. Absent from older versions. */
  window?: number
  lastNote: string
  current: string
  /** Its running builders: what each one is doing and when it last did something. Absent from older versions. */
  builderNow?: { desc: string; doing: string; lastAt: number }[]
  /** This session's tokens, main thread and its builders together. */
  tokens: number
  /** Builders this session started (finished and running) and their tokens. */
  builders: number
  builderTokens: number
  /** The team tag set with /chief-kit team, '' for none. */
  team: string
  /** The session's cost so far, as /cost totals it. */
  costUsd: number
  /** Its task list, last recap and the question it waits on. */
  steps: ChiefKitStep[]
  recap: string
  ask: string
  /** It leads its team, since when. Absent from older versions. */
  lead?: boolean
  leadSince?: number
  /** Its last report to another session, the report's first line, and commits it made since. */
  reportedAt?: number
  report?: string
  unreported?: number
  /** The machine it runs on. Absent from older versions. */
  host?: string
  /** On another machine: where its messages came from, so the lead can message it there. */
  address?: string
  /** On another machine and passed on by a session there (its id): no address of its own. */
  via?: string
}

/** A session on another machine that runs chief-kit: it messaged this one, so its address is known. */
export type ChiefKitContact = {
  sessionId: string
  /** Where to message it: the address its messages came from (bridge:session_..., uds:...). */
  address: string
  label: string
  host: string
  team: string
  heardAt: number
  /** Its name in the session list (its title there), to leave it out of the invite list. */
  listedAs?: string
  /** The person let it into the team here: they invited it, joined its invite or team, or pressed Accept. Only
   * trusted contacts are shown as team mates, get this session's status, or can lead it. */
  trusted?: boolean
  /** The token of the invite from it that this session accepted, sent back with this session's status. */
  token?: string
}

/** A session on another machine that says it is in this session's team but that the person has not let in. */
export type ChiefKitRequest = { sessionId: string; address: string; label: string; host: string; team: string; at: number }

/** An invitation to join a team, from a session on another machine or this one. */
export type ChiefKitInvite = { team: string; from: string; host: string; address: string; at: number; sessionId?: string; token?: string }

/** A row of the session list (the ListAgents tool), for inviting a session to the team. */
export type ChiefKitListed = { to: string; how: string; state: string }

/** The session's own figures from $.session.usage(). */
export type ChiefKitUsage = { ctx: number; window: number; costUsd: number }

export type ChiefKitModelTotal = { count: number; tokens: number; costUsd?: number; fresh?: number }

/** Every builder this session finished, kept when rows are cleared. */
export type ChiefKitTotals = {
  count: number
  tokens: number
  tools: number
  ms: number
  /** Estimated $ and the tokens that were not cache reads (input, cache writes, output). Absent on older totals. */
  costUsd?: number
  fresh?: number
  byModel: Record<string, ChiefKitModelTotal>
}

/** One step of the task list a session keeps (the one shown under its messages). */
export type ChiefKitStep = { content: string; status: 'pending' | 'in_progress' | 'completed' }

/** What a session is doing: its steps, its last recap, and the question it waits on, if any. */
export type ChiefKitProgress = { steps: ChiefKitStep[]; recap: string; ask: string; updatedAt: number }

declare module 'claude-code' {
  interface PluginState {
    'chief-kit': {
      builders: Shaped<ChiefKitBuilder[]>
      chief: Shaped<ChiefKitChief>
      meta: Shaped<ChiefKitMeta>
      peers: Shaped<ChiefKitPeer[]>
      usage: Shaped<ChiefKitUsage>
      totals: Shaped<ChiefKitTotals>
      progress: Shaped<ChiefKitProgress>
      tick: number
      contacts: Shaped<Record<string, ChiefKitContact>>
      invites: Shaped<ChiefKitInvite[]>
      listed: Shaped<{ rows: ChiefKitListed[]; error: string; at: number }>
      requests: Shaped<ChiefKitRequest[]>
    }
  }
}
