import { randomUUID } from "node:crypto"
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http"

interface Card {
  id: string
  kind: string
  date: string | null
  card_signal: number
  updated_at: number
  device_id: string
  deleted: boolean
}

interface Line {
  id: string
  card_id: string
  position: number
  text: string
  signal: string
  migrated_to: string | null
  updated_at: number
  device_id: string
  deleted: boolean
}

interface State {
  cards: Map<string, Card>
  lines: Map<string, Line>
}

interface Failure {
  method: string
  path: string
  status: number
}

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const LINES_PER_CARD = 10
const SETTABLE = new Set(["empty", "half", "done", "delegated"])
const states = new Map<string, State>()
const failures = new Map<string, Failure[]>()

interface Session {
  id: string
  user_agent: string
  created_at: string
  current: boolean
}

interface Account {
  email: string
  password: string
  sessions: Session[]
}

const MIN_PASSWORD_LENGTH = 12
const accounts = new Map<string, Account>()
// Tokens that signed out or deleted their account.
const gone = new Set<string>()

function invalid(message: string): HttpError {
  return new HttpError(400, message)
}

function validDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return false
  }
  const t = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === s
}

function checkDate(name: string, s: unknown): string {
  if (!validDate(s)) {
    throw invalid(`${name} must be YYYY-MM-DD`)
  }
  return s
}

function parseCardId(id: unknown): { kind: string; date: string | null } {
  if (id === "next" || id === "someday") {
    return { kind: id, date: null }
  }
  if (typeof id === "string" && id.startsWith("today:")) {
    const date = id.slice("today:".length)
    if (validDate(date)) {
      return { kind: "today", date }
    }
  }
  throw invalid(`invalid card id ${JSON.stringify(id)}`)
}

function stamp(prev: number): number {
  return Math.max(Date.now(), prev + 1)
}

function byPosition(a: Line, b: Line): number {
  return (
    a.position - b.position ||
    a.updated_at - b.updated_at ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
}

function liveLines(st: State, cardId: string, signals?: string[]): Line[] {
  return [...st.lines.values()]
    .filter(
      (l) =>
        l.card_id === cardId &&
        !l.deleted &&
        (!signals || signals.includes(l.signal))
    )
    .sort(byPosition)
}

function cardOrZero(st: State, id: string): Card {
  const { kind, date } = parseCardId(id)
  const c = st.cards.get(id)
  if (c && !c.deleted) {
    return c
  }
  return {
    id,
    kind,
    date,
    card_signal: 0,
    updated_at: 0,
    device_id: "",
    deleted: false,
  }
}

function cardLines(st: State, id: string) {
  return { card: cardOrZero(st, id), lines: liveLines(st, id) }
}

function ensureCard(st: State, id: string): Card {
  const { kind, date } = parseCardId(id)
  const prev = st.cards.get(id)
  if (prev && !prev.deleted) {
    return prev
  }
  const c: Card = {
    id,
    kind,
    date,
    card_signal: 0,
    updated_at: stamp(prev?.updated_at ?? 0),
    device_id: "web",
    deleted: false,
  }
  st.cards.set(id, c)
  return c
}

function freeSlot(st: State, cardId: string): number {
  const used = new Set(liveLines(st, cardId).map((l) => l.position))
  for (let p = 0; p < LINES_PER_CARD; p++) {
    if (!used.has(p)) {
      return p
    }
  }
  throw new HttpError(409, "card is full")
}

function liveLine(st: State, id: string): Line {
  const l = st.lines.get(id)
  if (!l || l.deleted) {
    throw new HttpError(404, "not found")
  }
  return l
}

function touch(st: State, l: Line, change: Partial<Line>): Line {
  const out = {
    ...l,
    ...change,
    updated_at: stamp(l.updated_at),
    device_id: "web",
  }
  st.lines.set(out.id, out)
  return out
}

function insertLine(
  st: State,
  cardId: string,
  text: string,
  position?: number
): Line {
  ensureCard(st, cardId)
  const free =
    Number.isInteger(position) &&
    position !== undefined &&
    position >= 0 &&
    position < LINES_PER_CARD &&
    !liveLines(st, cardId).some((l) => l.position === position)
  const l: Line = {
    id: randomUUID(),
    card_id: cardId,
    position: free ? position : freeSlot(st, cardId),
    text,
    signal: "empty",
    migrated_to: null,
    updated_at: Date.now(),
    device_id: "web",
    deleted: false,
  }
  st.lines.set(l.id, l)
  return l
}

function board(st: State, date: string) {
  const today = cardLines(st, `today:${date}`)
  const out = {
    today,
    next: cardLines(st, "next"),
    someday: cardLines(st, "someday"),
    carry_over: null as { from: Card; lines: Line[] } | null,
  }
  if (today.lines.length > 0) {
    return out
  }
  const prev = [...st.cards.values()]
    .filter((c) => c.kind === "today" && !c.deleted && (c.date ?? "") < date)
    .sort((a, b) => ((a.date ?? "") < (b.date ?? "") ? 1 : -1))[0]
  if (prev) {
    const open = liveLines(st, prev.id, ["empty", "half"])
    if (open.length > 0) {
      out.carry_over = { from: prev, lines: open }
    }
  }
  return out
}

function archive(st: State, query: URLSearchParams) {
  let limit = 0
  const raw = query.get("limit")
  if (raw !== null && raw !== "") {
    limit = Number(raw)
    if (!Number.isInteger(limit) || limit < 0) {
      throw invalid("invalid limit")
    }
  }
  const before = checkDate("before", query.get("before"))
  if (limit === 0) {
    limit = 60
  }
  limit = Math.max(1, Math.min(limit, 366))
  const cards = [...st.cards.values()]
    .filter((c) => c.kind === "today" && !c.deleted && (c.date ?? "") < before)
    .sort((a, b) => ((a.date ?? "") < (b.date ?? "") ? 1 : -1))
  return {
    cards: cards.slice(0, limit).map((card) => {
      const lines = liveLines(st, card.id)
      return {
        card,
        done: lines.filter((l) => l.signal === "done").length,
        total: lines.length,
      }
    }),
    more: cards.length > limit,
  }
}

type Body = Record<string, unknown>

function addLine(st: State, cardId: string, body: Body) {
  const text = typeof body.text === "string" ? body.text : ""
  if (text.trim() === "") {
    throw invalid("text is empty")
  }
  parseCardId(cardId)
  const position = typeof body.position === "number" ? body.position : undefined
  return insertLine(st, cardId, text, position)
}

function setCardSignal(st: State, cardId: string, body: Body) {
  const n = body.card_signal
  if (n === undefined || n === null) {
    throw invalid("card_signal is required")
  }
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 3) {
    throw invalid("card_signal must be 0 to 3")
  }
  const c = ensureCard(st, cardId)
  const out = {
    ...c,
    card_signal: n,
    updated_at: stamp(c.updated_at),
    device_id: "web",
  }
  st.cards.set(out.id, out)
  return out
}

function updateLine(st: State, id: string, body: Body) {
  const { text, signal } = body
  if (text === undefined && signal === undefined) {
    throw invalid("nothing to change")
  }
  if (text !== undefined && (typeof text !== "string" || text.trim() === "")) {
    throw invalid("text is empty")
  }
  if (signal !== undefined && !SETTABLE.has(String(signal))) {
    throw invalid("signal must be empty, half, done, or delegated")
  }
  const change: Partial<Line> = {}
  if (typeof text === "string") {
    change.text = text
  }
  if (typeof signal === "string") {
    change.signal = signal
  }
  return touch(st, liveLine(st, id), change)
}

function moveLine(st: State, id: string, body: Body) {
  const cardId = body.card_id
  parseCardId(cardId)
  const target = cardId as string
  const l = liveLine(st, id)
  if (l.card_id === target) {
    throw invalid(`line is already on ${JSON.stringify(target)}`)
  }
  ensureCard(st, target)
  return touch(st, l, { card_id: target, position: freeSlot(st, target) })
}

function carryOver(st: State, body: Body) {
  const from = body.from_card_id
  const { kind, date } = parseCardId(from)
  if (kind !== "today" || date === null) {
    throw invalid("from_card_id must be a Today card")
  }
  const to = checkDate("to_date", body.to_date)
  if (date >= to) {
    throw invalid(`to_date must be after ${date}`)
  }
  const ids = Array.isArray(body.line_ids) ? body.line_ids : []
  const copies: Line[] = []
  for (const id of ids) {
    const l = st.lines.get(String(id))
    if (!l || l.card_id !== from) {
      throw invalid(
        `line ${JSON.stringify(id)} is not on ${JSON.stringify(from)}`
      )
    }
    if (l.deleted || (l.signal !== "empty" && l.signal !== "half")) {
      continue
    }
    const copy = insertLine(st, `today:${to}`, l.text)
    touch(st, l, { signal: "migrated", migrated_to: copy.id })
    copies.push(copy)
  }
  return { lines: copies }
}

function clone(st: State): State {
  return { cards: new Map(st.cards), lines: new Map(st.lines) }
}

function stateFor(token: string): State {
  let st = states.get(token)
  if (!st) {
    st = { cards: new Map(), lines: new Map() }
    states.set(token, st)
  }
  return st
}

async function readBody(req: IncomingMessage): Promise<Body> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(chunk as Buffer)
  }
  if (chunks.length === 0) {
    return {}
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"))
  } catch {
    throw invalid("invalid json")
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw invalid("invalid json")
  }
  return parsed as Body
}

function send(res: ServerResponse, status: number, body?: unknown) {
  if (body === undefined) {
    res.writeHead(status).end()
    return
  }
  res
    .writeHead(status, { "Content-Type": "application/json" })
    .end(JSON.stringify(body))
}

function takeFailure(token: string, method: string, path: string) {
  const list = failures.get(token) ?? []
  const i = list.findIndex((f) => f.method === method && f.path === path)
  if (i < 0) {
    return null
  }
  return list.splice(i, 1)[0]
}

type Result = [number, unknown?]

function accountFor(token: string): Account {
  let a = accounts.get(token)
  if (!a) {
    a = {
      email: "ada@example.com",
      password: "correct horse battery staple",
      sessions: [
        {
          id: "aa".repeat(32),
          user_agent: "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Firefox/140.0",
          created_at: "2026-12-01T09:30:00Z",
          current: true,
        },
        {
          id: "bb".repeat(32),
          user_agent: "Glanced Android",
          created_at: "2026-11-12T18:00:00Z",
          current: false,
        },
      ],
    }
    accounts.set(token, a)
  }
  return a
}

function checkPassword(a: Account, given: unknown) {
  if (given !== a.password) {
    throw new HttpError(403, "wrong password")
  }
}

function accountRoute(
  token: string,
  method: string,
  parts: string[],
  body: Body
): Result | null {
  const [, kind, action, id] = parts
  if (method === "POST" && kind === "auth" && action === "logout" && !id) {
    gone.add(token)
    return [204]
  }
  if (kind !== "account") {
    return null
  }
  const a = accountFor(token)
  if (method === "GET" && !action) {
    return [200, { email: a.email, sessions: a.sessions }]
  }
  if (method === "POST" && action === "password" && !id) {
    checkPassword(a, body.current)
    if (typeof body.new !== "string" || body.new.length < MIN_PASSWORD_LENGTH) {
      throw invalid("password must be at least 12 characters")
    }
    a.password = body.new
    return [204]
  }
  if (method === "DELETE" && action === "sessions" && id) {
    if (!/^([0-9a-f]{2})+$/.test(id)) {
      throw invalid("invalid id")
    }
    a.sessions = a.sessions.filter((s) => s.id !== id)
    return [204]
  }
  if (method === "POST" && action === "delete" && !id) {
    checkPassword(a, body.password)
    gone.add(token)
    return [204]
  }
  return null
}

// Each handler returns [status, body]; writes run on a copy that is kept only
// on success, like the API's transactions.

function route(
  st: State,
  method: string,
  parts: string[],
  query: URLSearchParams,
  body: Body
): Result {
  const [v1, kind, id, action] = parts
  if (v1 !== "v1") {
    throw new HttpError(404, "not found")
  }
  if (method === "GET" && kind === "board" && !id) {
    return [200, board(st, checkDate("date", query.get("date")))]
  }
  if (method === "GET" && kind === "archive" && !id) {
    return [200, archive(st, query)]
  }
  if (kind === "carry-over" && method === "POST" && !id) {
    return [200, carryOver(st, body)]
  }
  if (kind === "cards" && id) {
    if (method === "GET" && !action) {
      parseCardId(id)
      return [200, cardLines(st, id)]
    }
    if (method === "POST" && action === "lines") {
      return [201, addLine(st, id, body)]
    }
    if (method === "PUT" && action === "signal") {
      parseCardId(id)
      return [200, setCardSignal(st, id, body)]
    }
  }
  if (kind === "lines" && id) {
    if (method === "PATCH" && !action) {
      return [200, updateLine(st, id, body)]
    }
    if (method === "POST" && action === "move") {
      return [200, moveLine(st, id, body)]
    }
    if (method === "DELETE" && !action) {
      touch(st, liveLine(st, id), { deleted: true })
      return [204]
    }
  }
  throw new HttpError(404, "not found")
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://mock")
  const method = req.method ?? "GET"
  const path = decodeURIComponent(url.pathname)
  if (method === "GET" && path === "/healthz") {
    send(res, 200, { status: "ok" })
    return
  }
  const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1]
  if (!token || gone.has(token)) {
    send(res, 401, { error: "unauthorized" })
    return
  }
  const body = await readBody(req)
  if (method === "POST" && path === "/__seed") {
    const st: State = { cards: new Map(), lines: new Map() }
    for (const c of (body.cards ?? []) as Card[]) {
      st.cards.set(c.id, c)
    }
    for (const l of (body.lines ?? []) as Line[]) {
      st.lines.set(l.id, l)
    }
    states.set(token, st)
    send(res, 204)
    return
  }
  if (method === "POST" && path === "/__fail") {
    const list = failures.get(token) ?? []
    list.push(body as unknown as Failure)
    failures.set(token, list)
    send(res, 204)
    return
  }
  const failure = takeFailure(token, method, path)
  if (failure) {
    send(res, failure.status, { error: "injected failure" })
    return
  }
  const parts = url.pathname
    .split("/")
    .filter(Boolean)
    .map((p) => decodeURIComponent(p))
  const account = accountRoute(token, method, parts, body)
  if (account) {
    send(res, ...account)
    return
  }
  const draft = clone(stateFor(token))
  const [status, out] = route(draft, method, parts, url.searchParams, body)
  states.set(token, draft)
  send(res, status, out)
}

const port = Number(process.env.MOCK_API_PORT ?? 18081)

createServer((req, res) => {
  handle(req, res).catch((err: unknown) => {
    if (err instanceof HttpError) {
      send(res, err.status, { error: err.message })
      return
    }
    console.error(err)
    send(res, 500, { error: "internal error" })
  })
}).listen(port, "127.0.0.1", () => {
  console.log(`mock glanced-api on http://127.0.0.1:${port}`)
})
