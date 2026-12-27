import { describe, expect, it } from "vitest"

import { errors, lookup, notices } from "@/lib/account"

describe("lookup", () => {
  it("returns the message for a known code", () => {
    expect(lookup(notices, "password")).toBe("Password changed.")
    expect(lookup(errors, "wrong-password")).toBe("Current password is wrong.")
  })

  it("ignores codes it does not know", () => {
    expect(lookup(notices, "nope")).toBeNull()
    expect(lookup(notices, "constructor")).toBeNull()
    expect(lookup(notices, ["password"])).toBeNull()
    expect(lookup(notices, undefined)).toBeNull()
  })
})
