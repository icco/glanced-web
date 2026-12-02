import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const { ApiError, CardFullError, createApi, UnauthorizedError } =
  await import("@/lib/api")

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
})
