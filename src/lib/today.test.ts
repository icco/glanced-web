import { describe, expect, it } from "vitest"

import { formatDate, formatDay, localDate, validTimeZone } from "@/lib/today"

describe("localDate", () => {
  it("uses the browser's zone, not the server's", () => {
    const instant = new Date("2026-12-02T23:30:00Z")
    expect(localDate(instant, "America/New_York")).toBe("2026-12-02")
    expect(localDate(instant, "Asia/Tokyo")).toBe("2026-12-03")
    expect(localDate(instant, "UTC")).toBe("2026-12-02")
  })

  it("rolls over at local midnight", () => {
    expect(
      localDate(new Date("2026-12-03T04:59:00Z"), "America/New_York")
    ).toBe("2026-12-02")
    expect(
      localDate(new Date("2026-12-03T05:00:00Z"), "America/New_York")
    ).toBe("2026-12-03")
  })
})

describe("validTimeZone", () => {
  it("accepts IANA zones and rejects the rest", () => {
    expect(validTimeZone("Europe/London")).toBe("Europe/London")
    expect(validTimeZone("Not/AZone")).toBeNull()
    expect(validTimeZone("")).toBeNull()
    expect(validTimeZone(undefined)).toBeNull()
  })
})

describe("formatDay", () => {
  it("names the weekday and date without shifting zones", () => {
    expect(formatDay("2026-12-02")).toBe("Wed, Dec 2")
    expect(formatDay("2027-01-01")).toBe("Fri, Jan 1")
  })
})

describe("formatDate", () => {
  it("shows the day an instant fell on in the given zone", () => {
    const instant = "2026-12-02T03:30:00Z"
    expect(formatDate(instant, "UTC")).toBe("Dec 2, 2026")
    expect(formatDate(instant, "America/New_York")).toBe("Dec 1, 2026")
  })
})
