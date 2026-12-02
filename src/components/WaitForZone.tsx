import { TodaySync } from "@/components/TodaySync"

// Shown until TodaySync sets the time zone cookie and refreshes.
export function WaitForZone() {
  return (
    <>
      <TodaySync />
      <div className="grid place-items-center py-20">
        <span className="loading loading-md loading-dots" />
        <span className="sr-only">Loading</span>
      </div>
    </>
  )
}
