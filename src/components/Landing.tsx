import { glyphs, LINES_PER_CARD, type Signal, signalLabels } from "@/lib/model"
import { site } from "@/lib/site"

const APK_URL = "https://github.com/icco/glanced/releases/latest"

const cards = [
  {
    name: "Today",
    body: "A fresh card each day. When a new day starts, Glanced offers to carry over what you left unfinished.",
  },
  {
    name: "Next",
    body: "What comes after today. Pull lines onto Today when you are ready for them.",
  },
  {
    name: "Someday",
    body: "Ideas and maybe-laters, kept out of the way until you want them.",
  },
]

const signals: Signal[] = ["empty", "half", "done", "delegated", "migrated"]

export function Landing() {
  return (
    <div className="mx-auto max-w-5xl space-y-16 px-4 py-16 md:px-6">
      <section className="space-y-6 text-center">
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
          {site.name}
        </h1>
        <p className="mx-auto max-w-2xl text-xl text-base-content/70">
          {site.description}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {/* The Go server owns these pages, so they need a full page load. */}
          <a href="/signup" className="btn btn-primary">
            Sign up
          </a>
          <a href="/login" className="btn">
            Sign in
          </a>
          <a href={APK_URL} className="btn btn-ghost">
            Get the Android app
          </a>
        </div>
      </section>

      <section aria-labelledby="cards-heading" className="space-y-6">
        <h2 id="cards-heading" className="text-center text-3xl font-bold">
          Three cards
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <div key={c.name} className="card bg-base-200">
              <div className="card-body">
                <h3 className="card-title">{c.name}</h3>
                <p className="text-base-content/80">{c.body}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-center text-base-content/80">
          Each card holds {LINES_PER_CARD} lines. When one fills up, finish,
          move, or drop something before you add more.
        </p>
      </section>

      <section aria-labelledby="signals-heading" className="space-y-6">
        <h2 id="signals-heading" className="text-center text-3xl font-bold">
          Signals
        </h2>
        <ul className="mx-auto grid max-w-md gap-2">
          {signals.map((s) => (
            <li key={s} className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="w-6 text-center text-2xl leading-none"
              >
                {glyphs[s]}
              </span>
              <span>{signalLabels[s]}</span>
            </li>
          ))}
        </ul>
        <p className="text-center text-base-content/80">
          The web and the Android app share one account, and an edit in either
          place shows up in the other.
        </p>
      </section>
    </div>
  )
}
