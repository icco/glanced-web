import "server-only"

import type {
  Account,
  ArchiveRow,
  Board,
  Card,
  CardLines,
  Line,
  Signal,
} from "@/lib/model"

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = new.target.name
    this.status = status
  }
}

export class UnauthorizedError extends ApiError {}

export class CardFullError extends ApiError {}

export class WrongPasswordError extends ApiError {}

export interface Api {
  getBoard(token: string, date: string): Promise<Board>
  getArchive(
    token: string,
    before: string,
    limit?: number
  ): Promise<{ cards: ArchiveRow[]; more: boolean }>
  getCard(token: string, id: string): Promise<CardLines>
  addLine(
    token: string,
    cardId: string,
    text: string,
    position?: number
  ): Promise<Line>
  updateLine(
    token: string,
    id: string,
    patch: { text?: string; signal?: Signal }
  ): Promise<Line>
  moveLine(token: string, id: string, cardId: string): Promise<Line>
  deleteLine(token: string, id: string): Promise<void>
  setCardSignal(token: string, cardId: string, n: number): Promise<Card>
  carryOver(
    token: string,
    fromCardId: string,
    toDate: string,
    lineIds: string[]
  ): Promise<Line[]>
  getAccount(token: string): Promise<Account>
  changePassword(token: string, current: string, next: string): Promise<void>
  revokeSession(token: string, id: string): Promise<void>
  deleteAccount(token: string, password: string): Promise<void>
  logout(token: string): Promise<void>
}

export function createApi(baseUrl: string, fetchFn: typeof fetch = fetch): Api {
  const root = baseUrl.replace(/\/+$/, "")
  const seg = encodeURIComponent

  async function call<T>(
    token: string,
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json"
    }
    const res = await fetchFn(`${root}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    })
    if (res.status === 204) {
      return undefined as T
    }
    const data: unknown = await res.json().catch(() => null)
    if (!res.ok) {
      const reason =
        data && typeof data === "object" && "error" in data
          ? String(data.error)
          : `${method} ${path} returned ${res.status}`
      if (res.status === 401) {
        throw new UnauthorizedError(res.status, reason)
      }
      if (res.status === 403) {
        throw new WrongPasswordError(res.status, reason)
      }
      if (res.status === 409) {
        throw new CardFullError(res.status, reason)
      }
      throw new ApiError(res.status, reason)
    }
    return data as T
  }

  return {
    getBoard: (token, date) =>
      call(token, "GET", `/v1/board?date=${seg(date)}`),
    getArchive: (token, before, limit) =>
      call(
        token,
        "GET",
        `/v1/archive?before=${seg(before)}${limit === undefined ? "" : `&limit=${limit}`}`
      ),
    getCard: (token, id) => call(token, "GET", `/v1/cards/${seg(id)}`),
    addLine: (token, cardId, text, position) =>
      call(token, "POST", `/v1/cards/${seg(cardId)}/lines`, {
        text,
        position,
      }),
    updateLine: (token, id, patch) =>
      call(token, "PATCH", `/v1/lines/${seg(id)}`, patch),
    moveLine: (token, id, cardId) =>
      call(token, "POST", `/v1/lines/${seg(id)}/move`, { card_id: cardId }),
    deleteLine: (token, id) => call(token, "DELETE", `/v1/lines/${seg(id)}`),
    setCardSignal: (token, cardId, n) =>
      call(token, "PUT", `/v1/cards/${seg(cardId)}/signal`, {
        card_signal: n,
      }),
    carryOver: async (token, fromCardId, toDate, lineIds) =>
      (
        await call<{ lines: Line[] }>(token, "POST", "/v1/carry-over", {
          from_card_id: fromCardId,
          to_date: toDate,
          line_ids: lineIds,
        })
      ).lines,
    getAccount: (token) => call(token, "GET", "/v1/account"),
    changePassword: (token, current, next) =>
      call(token, "POST", "/v1/account/password", { current, new: next }),
    revokeSession: (token, id) =>
      call(token, "DELETE", `/v1/account/sessions/${seg(id)}`),
    deleteAccount: (token, password) =>
      call(token, "POST", "/v1/account/delete", { password }),
    logout: (token) => call(token, "POST", "/v1/auth/logout"),
  }
}

export function api(): Api {
  const url = process.env.GLANCED_API_URL
  if (!url) {
    throw new Error("GLANCED_API_URL is not set")
  }
  return createApi(url)
}
