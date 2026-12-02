import { CardPanel } from "@/components/CardPanel"
import { CarryOverDialog } from "@/components/CarryOverDialog"
import { Keyboard } from "@/components/Keyboard"
import { api } from "@/lib/api"
import { fullCardIds } from "@/lib/model"
import { orLogin } from "@/lib/session"
import { formatDay } from "@/lib/today"

export async function Board({ token, date }: { token: string; date: string }) {
  const board = await orLogin(api().getBoard(token, date))
  const todayId = `today:${date}`
  const shared = { today: date, fullCardIds: fullCardIds(board, date) }
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 md:grid-cols-3">
      <CardPanel
        title="Today"
        subtitle={formatDay(date)}
        cardId={todayId}
        data={board.today}
        {...shared}
      />
      <CardPanel title="Next" cardId="next" data={board.next} {...shared} />
      <CardPanel
        title="Someday"
        cardId="someday"
        data={board.someday}
        {...shared}
      />
      {board.carry_over && (
        <CarryOverDialog
          key={board.carry_over.from.id}
          offer={board.carry_over}
          today={date}
        />
      )}
      <Keyboard />
    </div>
  )
}
