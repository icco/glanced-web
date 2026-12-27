export const TZ_COOKIE = "glanced_tz"

export function localDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function validTimeZone(tz: string | undefined): string | null {
  if (!tz) {
    return null
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz })
    return tz
  } catch {
    return null
  }
}

// Dates are calendar days, so format them in UTC to keep the day fixed.
export function formatDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
}

export function formatDate(instant: string, timeZone: string): string {
  return new Date(instant).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone,
  })
}
