import { CardPanel } from "@/components/CardPanel"
import { api } from "@/lib/api"
import { orLogin } from "@/lib/session"
import { formatDay } from "@/lib/today"

export async function Board({ token, date }: { token: string; date: string }) {
  const board = await orLogin(api().getBoard(token, date))
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 md:grid-cols-3">
      <CardPanel
        title="Today"
        subtitle={formatDay(date)}
        cardId={`today:${date}`}
        data={board.today}
        today={date}
      />
      <CardPanel title="Next" cardId="next" data={board.next} today={date} />
      <CardPanel
        title="Someday"
        cardId="someday"
        data={board.someday}
        today={date}
      />
    </div>
  )
}
