import { unstable_rethrow } from "next/navigation"

import type { ActionResult } from "@/app/actions"

export const SAVE_FAILED = "Couldn't save. Try again."

// A server action rejects when the network drops or the deploy changed; turn
// that into a failed result so the page keeps what the user typed.
export async function callAction(
  action: () => Promise<ActionResult>
): Promise<ActionResult> {
  try {
    return await action()
  } catch (err) {
    unstable_rethrow(err)
    console.error(err)
    return { ok: false, error: SAVE_FAILED }
  }
}
