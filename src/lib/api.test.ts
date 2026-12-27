import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const {
  ApiError,
  CardFullError,
  createApi,
  UnauthorizedError,
  WrongPasswordError,
} = await import("@/lib/api")

const base = "http://glanced-api:8080"

function fake(status: number, body?: unknown) {
  const calls: { url: string; init: RequestInit }[] = []
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  }) as unknown as typeof fetch
  return { calls, api: createApi(base, fetchFn) }
}

describe("createApi", () => {
  it("sends the bearer token and date", async () => {
    const { calls, api } = fake(200, {
      today: {},
      next: {},
      someday: {},
      carry_over: null,
    })
    await api.getBoard("t", "2026-12-02")
    expect(calls[0].url).toBe(`${base}/v1/board?date=2026-12-02`)
    expect(new Headers(calls[0].init.headers).get("Authorization")).toBe(
      "Bearer t"
    )
  })

  it("encodes card ids", async () => {
    const { calls, api } = fake(200, { card: {}, lines: [] })
    await api.getCard("t", "today:2026-12-02")
    expect(calls[0].url).toBe(`${base}/v1/cards/today%3A2026-12-02`)
  })

  it("sends json bodies", async () => {
    const { calls, api } = fake(201, { id: "l1" })
    await api.addLine("t", "next", "Taxes", 3)
    expect(calls[0].init.method).toBe("POST")
    expect(calls[0].url).toBe(`${base}/v1/cards/next/lines`)
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      text: "Taxes",
      position: 3,
    })
  })

  it("throws UnauthorizedError on 401", async () => {
    const { api } = fake(401, { error: "unauthorized" })
    await expect(api.getBoard("t", "2026-12-02")).rejects.toBeInstanceOf(
      UnauthorizedError
    )
  })

  it("throws CardFullError on 409 with the server message", async () => {
    const { api } = fake(409, { error: "card is full" })
    const err = await api.addLine("t", "next", "x").catch((e: unknown) => e)
    expect(err).toBeInstanceOf(CardFullError)
    expect((err as Error).message).toBe("card is full")
  })

  it("throws ApiError with status on 500", async () => {
    const { api } = fake(500, { error: "internal error" })
    const err = await api.getCard("t", "next").catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as InstanceType<typeof ApiError>).status).toBe(500)
  })

  it("deleteLine resolves on 204", async () => {
    const { calls, api } = fake(204)
    await expect(api.deleteLine("t", "l1")).resolves.toBeUndefined()
    expect(calls[0].init.method).toBe("DELETE")
  })

  it("unwraps carry-over copies", async () => {
    const { api } = fake(200, { lines: [{ id: "c1" }] })
    const copies = await api.carryOver("t", "today:2026-12-01", "2026-12-02", [
      "a",
    ])
    expect(copies.map((l) => l.id)).toEqual(["c1"])
  })

  it("reads the account", async () => {
    const account = { email: "ada@example.com", sessions: [] }
    const { calls, api } = fake(200, account)
    expect(await api.getAccount("t")).toEqual(account)
    expect(calls[0].init.method).toBe("GET")
    expect(calls[0].url).toBe(`${base}/v1/account`)
  })

  it("changes the password", async () => {
    const { calls, api } = fake(204)
    await api.changePassword("t", "old password", "a new passphrase")
    expect(calls[0].init.method).toBe("POST")
    expect(calls[0].url).toBe(`${base}/v1/account/password`)
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      current: "old password",
      new: "a new passphrase",
    })
  })

  it("revokes a session by id", async () => {
    const { calls, api } = fake(204)
    await api.revokeSession("t", "ab/12")
    expect(calls[0].init.method).toBe("DELETE")
    expect(calls[0].url).toBe(`${base}/v1/account/sessions/ab%2F12`)
  })

  it("deletes the account", async () => {
    const { calls, api } = fake(204)
    await api.deleteAccount("t", "old password")
    expect(calls[0].init.method).toBe("POST")
    expect(calls[0].url).toBe(`${base}/v1/account/delete`)
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      password: "old password",
    })
  })

  it("signs the session out", async () => {
    const { calls, api } = fake(204)
    await api.logout("t")
    expect(calls[0].init.method).toBe("POST")
    expect(calls[0].url).toBe(`${base}/v1/auth/logout`)
  })

  it("throws WrongPasswordError on 403", async () => {
    const { api } = fake(403, { error: "wrong password" })
    await expect(api.deleteAccount("t", "nope")).rejects.toBeInstanceOf(
      WrongPasswordError
    )
  })
})
