import { SAVE_FAILED } from "@/lib/action"

export const MIN_PASSWORD_LENGTH = 12

export const notices = {
  password: "Password changed.",
  revoked: "Device signed out.",
} as const

export const errors = {
  "wrong-password": "Current password is wrong.",
  "weak-password": `Use a new password of at least ${MIN_PASSWORD_LENGTH} characters.`,
  "delete-wrong-password": "Password is wrong; account not deleted.",
  failed: SAVE_FAILED,
} as const

// Codes arrive in the query string, so only known ones turn into text.
export function lookup(
  messages: Record<string, string>,
  code: unknown
): string | null {
  return typeof code === "string" && Object.hasOwn(messages, code)
    ? messages[code]
    : null
}
