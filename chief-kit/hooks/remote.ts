// chief-kit across machines: the messages one session's chief-kit sends another's, and the helpers that read them.
// Messages go through Claude Code's own messaging between sessions (Remote Control reaches other machines). The
// receiving chief-kit takes each one before it is queued, so Claude never reads it and it costs no tokens. A
// session without chief-kit would show it to its Claude, so every message starts with a line saying to ignore it.

import type { ChiefKitContact as Contact, ChiefKitListed as Listed, ChiefKitPeer as Peer } from '../types'

export const MARK = 'chief-kit/2 '
const NOTE = '(An automatic message between chief-kit panes. If this session has no chief-kit, ignore it: no reply is needed.)\n'

export type Wire =
  /** The sender's status, and the team mates on its machine (relay) that the receiver cannot see. `token` answers
   * an invite this session accepted, so the inviter knows who it is. */
  | { type: 'status'; host: string; peer: Peer; relay?: Peer[]; token?: string }
  /** Join team `team`: shown to the person, never joined without them. */
  | { type: 'invite'; host: string; sessionId: string; label: string; team: string; token?: string }
  /** The sender left `team` or ended. */
  | { type: 'bye'; host: string; sessionId: string; team: string }

export const encode = (w: Wire) => NOTE + MARK + JSON.stringify(w)

// ---------- checks on what other sessions send ----------
// A message can come from any session that can reach this one, and its text decides file names and words that
// reach Claude. So everything in it is checked and cut down to what chief-kit knows before it is used.

/** A session id: it becomes part of a file name, so letters, digits, - and _ only. */
export const isId = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v)

/** An address messages come from (bridge:session_…, uds:…): no quotes, spaces or line breaks. */
export const isAddress = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_:./@-]{1,200}$/.test(v)

/** A name for people to read and for Claude to be told: one line, no quotes, brackets or markup, cut short. */
export const plain = (v: unknown, max = 40): string =>
  (typeof v === 'string' ? v : '')
    .replace(/[^\p{L}\p{N} ._,:()#&+'-]/gu, ' ')
    .replace(/'/g, '’')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)

/** Text only shown in the pane: one line, no control characters, cut short. */
const line = (v: unknown, max: number): string =>
  (typeof v === 'string' ? v : '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max)

/** A team name: what /chief-kit team accepts. */
export const cleanTeam = (v: unknown): string => plain(v, 40)

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)

/** A peer's status as chief-kit keeps it: known fields only, each checked; undefined when its id is not an id.
 * A lead claim from the future is brought back to `now`, so it can't outrank every later one. */
export function cleanPeer(v: unknown, now: number): Peer | undefined {
  if (!v || typeof v !== 'object') return undefined
  const p = v as Record<string, unknown>
  if (!isId(p.id)) return undefined
  const steps = Array.isArray(p.steps) ? p.steps.slice(0, 15) : []
  const doing = Array.isArray(p.builderNow) ? p.builderNow.slice(0, 10) : []
  return {
    id: p.id,
    label: plain(p.label),
    cwd: line(p.cwd, 200),
    working: p.working === true,
    updatedAt: Math.min(num(p.updatedAt), now),
    running: num(p.running),
    done: num(p.done),
    ctx: num(p.ctx),
    window: p.window === undefined ? undefined : num(p.window),
    lastNote: line(p.lastNote, 200),
    current: line(p.current, 200),
    builderNow: doing.map(b => {
      const x = (b ?? {}) as Record<string, unknown>
      return { desc: line(x.desc, 80), doing: line(x.doing, 120), lastAt: Math.min(num(x.lastAt), now) }
    }),
    tokens: num(p.tokens),
    builders: num(p.builders),
    builderTokens: num(p.builderTokens),
    team: cleanTeam(p.team),
    costUsd: num(p.costUsd),
    steps: steps.map(s => {
      const x = (s ?? {}) as Record<string, unknown>
      const status = x.status === 'completed' || x.status === 'in_progress' ? x.status : 'pending'
      return { content: line(x.content, 120), status }
    }),
    recap: line(p.recap, 300),
    ask: line(p.ask, 200),
    lead: p.lead === true ? true : undefined,
    leadSince: p.lead === true ? Math.min(num(p.leadSince), now) : undefined,
    reportedAt: p.reportedAt === undefined ? undefined : Math.min(num(p.reportedAt), now),
    report: p.report === undefined ? undefined : line(p.report, 200),
    unreported: p.unreported === undefined ? undefined : num(p.unreported),
    host: plain(p.host, 60) || undefined,
  }
}

/** A message from another session, checked: undefined when anything it depends on is not what it should be. */
export function cleanWire(w: Wire, now: number): Wire | undefined {
  const host = plain((w as { host?: unknown }).host, 60)
  const token = (t: unknown) => (typeof t === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(t) ? t : undefined)
  if (w.type === 'status') {
    const peer = cleanPeer(w.peer, now)
    if (!peer) return undefined
    const relay = (Array.isArray(w.relay) ? w.relay : []).slice(0, 20).map(r => cleanPeer(r, now)).filter((r): r is Peer => !!r)
    const t = token(w.token)
    return { type: 'status', host, peer, ...(relay.length ? { relay } : {}), ...(t ? { token: t } : {}) }
  }
  if (w.type === 'invite') {
    const team = cleanTeam(w.team)
    if (!isId(w.sessionId) || !team) return undefined
    const t = token(w.token)
    return { type: 'invite', host, sessionId: w.sessionId, label: plain(w.label), team, ...(t ? { token: t } : {}) }
  }
  if (w.type === 'bye') {
    if (!isId(w.sessionId)) return undefined
    return { type: 'bye', host, sessionId: w.sessionId, team: cleanTeam(w.team) }
  }
  return undefined
}

/** The chief-kit message in a delivery, framing and all; undefined for anything else. */
export function decode(text: string): Wire | undefined {
  const i = text.indexOf(MARK)
  if (i < 0) return undefined
  const rest = text.slice(i + MARK.length)
  try {
    const w = JSON.parse(rest.slice(0, rest.lastIndexOf('}') + 1)) as Wire
    return w && typeof w === 'object' && typeof w.type === 'string' ? w : undefined
  } catch {
    return undefined
  }
}

/** Where a delivery came from, as its frame says: the address an answer goes to. Only a frame at the very start
 * counts (after Claude Code's own fixed lead-in line, if any), so a frame written in the message's own text is never
 * read, and a delivery without a frame has no sender. A session's listed name can't be
 * used: the [ref] after it differs from one machine to the next. */
export function envelope(text: string): { from: string; name: string } {
  const head = /^\s*(?:Another Claude session sent a message:\s*)?<cross-session-message[^>]*>/.exec(text)?.[0] ?? ''
  return { from: /\sfrom="([^"]+)"/.exec(head)?.[1] ?? '', name: /\sfrom-name="([^"]+)"/.exec(head)?.[1] ?? '' }
}

/** The machine name as people say it: no ".local", no domain. */
export const shortHost = (h: string) => h.replace(/\.local$/i, '').split('.')[0] ?? h

/** The fields a status message changes on: when none changed, a message goes only as a heartbeat. */
export const signature = (p: Peer) =>
  JSON.stringify([p.label, p.team, p.working, p.running, p.lead, p.leadSince, p.unreported, p.reportedAt, p.ask, p.steps?.map(x => x.status), p.recap])

/** The session list's rows ("  Name [ref]  ·  kind  ·  state ..."); the first line names this session. */
export function parseList(text: string): { me: string; rows: Listed[] } {
  const me = /This session is (.+?) [—-] the name/.exec(text)?.[1]?.trim() ?? ''
  const rows: Listed[] = []
  for (const line of text.split('\n')) {
    if (!/^\s{2}\S/.test(line) || !line.includes(' · ')) continue
    const parts = line.trim().split(/\s+·\s+/)
    const to = parts[0] ?? ''
    if (!to) continue
    rows.push({
      to,
      how: parts.find(x => /Remote Control|Desktop|cloud|terminal|ssh/i.test(x)) ?? parts[1] ?? '',
      state: parts.find(x => /^(idle|busy|offline|running|working|waiting)/i.test(x)) ?? '',
    })
  }
  return { me, rows }
}

/** The live teams: from sessions on this machine, sessions elsewhere and contacts, with their size and lead. */
export function teamsOf(peers: readonly Peer[], contacts: readonly Contact[], now: number, freshMs: number) {
  const teams = new Map<string, { team: string; members: Set<string>; hosts: Set<string>; lead: string }>()
  const add = (team: string, id: string, host: string | undefined, lead?: string) => {
    if (!team) return
    const t = teams.get(team) ?? { team, members: new Set(), hosts: new Set(), lead: '' }
    t.members.add(id)
    if (host) t.hosts.add(shortHost(host))
    if (lead) t.lead = lead
    teams.set(team, t)
  }
  for (const p of peers) if (now - p.updatedAt < freshMs) add(p.team, p.id, p.host, p.lead ? p.label : undefined)
  for (const c of contacts) if (now - c.heardAt < freshMs) add(c.team, c.sessionId, c.host)
  return [...teams.values()].map(t => ({ team: t.team, size: t.members.size, hosts: [...t.hosts], lead: t.lead })).sort((a, b) => b.size - a.size)
}

/** The live invite token by that name: only the store's own keys count, never a name like 'constructor' that every
 * object has. */
export function tokenOf<T>(tokens: Record<string, T>, token: string | undefined): T | undefined {
  return token && Object.hasOwn(tokens, token) ? tokens[token] : undefined
}
