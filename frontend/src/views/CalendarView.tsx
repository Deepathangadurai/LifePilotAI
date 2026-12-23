import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  apiRequest,
  formatLongDate,
  localDayISO,
  shiftIsoDay,
  type CalendarEventItem,
  type ProjectItem,
  type ReminderItem,
} from '../api'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  SparklesIcon,
} from '../components/Icons'
import { MiniActivityBars, ModalDialog } from '../components/ProgressRing'

type CalendarViewProps = {
  version: number
  reminders: ReminderItem[]
  projects: ProjectItem[]
  onChanged: () => void
}

export default function CalendarView({
  version,
  reminders,
  projects,
  onChanged,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month')
  const [month, setMonth] = useState(() => localDayISO().slice(0, 7))
  const [picked, setPicked] = useState(localDayISO)
  const [blockItems, setBlockItems] = useState<CalendarEventItem[]>([])
  const [error, setError] = useState('')
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    let live = true
    setError('')
    apiRequest<{ day: string; text: string }[]>(`calendar/${month}`)
      .then((blocks) => {
        if (!live) return
        setBlockItems(blocks.map((b) => ({ ...b, source: 'block' as const })))
      })
      .catch(() => live && setError('Could not load calendar events.'))
    return () => {
      live = false
    }
  }, [month, version])

  const allItems = useMemo<CalendarEventItem[]>(() => {
    const remEvents: CalendarEventItem[] = reminders.map((r) => ({
      day: localDayISO(new Date(r.due * 1000)),
      text: `Reminder: ${r.text}`,
      source: 'reminder',
    }))
    const projEvents: CalendarEventItem[] = projects
      .filter((p) => p.deadline)
      .map((p) => ({
        day: p.deadline,
        text: `Deadline: ${p.name}`,
        source: 'deadline',
      }))
    return [...blockItems, ...remEvents, ...projEvents]
  }, [blockItems, reminders, projects])

  const [y, m] = month.split('-').map(Number)
  const blanks = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const daysInMonth = new Date(y, m, 0).getDate()
  const monthDays = Array.from(
    { length: daysInMonth },
    (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`
  )

  const weekDays = useMemo(() => {
    const [py, pm, pd] = picked.split('-').map(Number)
    const dt = new Date(py, (pm || 1) - 1, pd || 1)
    const offset = (dt.getDay() + 6) % 7
    const monday = shiftIsoDay(picked, -offset)
    return Array.from({ length: 7 }, (_, i) => shiftIsoDay(monday, i))
  }, [picked])

  const monthLabel = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  function shiftMonth(delta: number) {
    const dt = new Date(y, m - 1 + delta, 1)
    const nextMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
    setMonth(nextMonth)
    setPicked(`${nextMonth}-01`)
  }

  const dayEvents = allItems.filter((i) => i.day === picked)

  // Compute weekly activity bar chart across month
  const weeklyActivity = useMemo(() => {
    const buckets = [0, 0, 0, 0, 0, 0, 0]
    monthDays.forEach((d, idx) => {
      const count = allItems.filter((i) => i.day === d).length
      buckets[idx % 7] += count
    })
    return buckets.map((v) => Math.max(1, v))
  }, [monthDays, allItems])

  async function addEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setError('')
    try {
      await apiRequest(`days/${picked}/blocks`, 'POST', body)
      setAddOpen(false)
      form.reset()
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check event times.')
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-white">Calendar</h1>
          <div className="inline-flex rounded-xl border border-indigo-400/20 bg-[#0a1029] p-1">
            {(['month', 'week', 'day'] as const).map((mode) => {
              const active = viewMode === mode
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="calendar-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600"
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="btn-ghost !px-2.5"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <span className="min-w-36 text-center text-sm font-semibold text-white">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="btn-ghost !px-2.5"
          >
            <ChevronRightIcon size={16} />
          </button>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) {
                setMonth(e.target.value)
                setPicked(`${e.target.value}-01`)
              }
            }}
            aria-label="Select month"
            className="w-7 cursor-pointer bg-transparent text-xs [color-scheme:dark]"
            title="Jump to month"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      {/* Main Grid */}
      <div className="split-workspace-grid">
        {/* Left Calendar Surface */}
        <section className="glass-card p-4 sm:p-6 space-y-4">
          {viewMode === 'month' && (
            <>
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-slate-400">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: blanks }, (_, i) => (
                  <span key={`blank-${i}`} aria-hidden="true" />
                ))}
                {monthDays.map((d) => {
                  const selected = d === picked
                  const dayDots = allItems.filter((i) => i.day === d)
                  const isToday = d === localDayISO()
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPicked(d)}
                      aria-pressed={selected}
                      aria-label={`${d}${dayDots.length ? `, ${dayDots.length} events` : ''}`}
                      className={`calendar-day-btn relative flex flex-col items-center justify-center gap-1 rounded-xl min-h-11 sm:min-h-14 w-full text-xs sm:text-sm font-semibold transition-all ${
                        selected
                          ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-[0_6px_20px_-4px_rgba(47,107,255,0.75)] ring-1 ring-cyan-300/60'
                          : isToday
                            ? 'border border-cyan-400/50 bg-cyan-500/12 text-cyan-200 hover:bg-cyan-500/20'
                            : 'border border-white/[0.06] bg-white/[0.025] text-slate-200 hover:border-indigo-400/30 hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="tabular-nums">{Number(d.slice(8))}</span>
                      {dayDots.length > 0 && (
                        <span className="flex items-center gap-0.5" aria-hidden="true">
                          {dayDots.slice(0, 3).map((ev, idx) => (
                            <span
                              key={idx}
                              className={`h-1.5 w-1.5 rounded-full ${
                                ev.source === 'reminder'
                                  ? 'bg-fuchsia-400'
                                  : ev.source === 'deadline'
                                    ? 'bg-amber-400'
                                    : 'bg-cyan-300'
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {viewMode === 'week' && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Week of {formatLongDate(weekDays[0])}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {weekDays.map((d) => {
                  const evs = allItems.filter((i) => i.day === d)
                  const selected = d === picked
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPicked(d)}
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        selected
                          ? 'border-cyan-400/50 bg-blue-600/20'
                          : 'border-white/10 bg-white/[0.03] hover:border-indigo-400/35'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">{formatLongDate(d)}</span>
                        <span className="text-xs text-cyan-300 tabular-nums">{evs.length}</span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {evs.length > 0 ? evs.map((x) => x.text).join(' • ') : 'No events'}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {viewMode === 'day' && (
            <div className="space-y-3 py-2">
              <h2 className="text-base font-bold text-white">{formatLongDate(picked)}</h2>
              {dayEvents.length === 0 ? (
                <p className="text-sm text-slate-400">Nothing scheduled on this day yet.</p>
              ) : (
                <ul className="space-y-2">
                  {dayEvents.map((ev, i) => (
                    <li
                      key={i}
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white"
                    >
                      {ev.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Right Selected Day Events */}
        <aside className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Selected Day</h2>
              <p className="text-xs text-cyan-300">{formatLongDate(picked)}</p>
            </div>
            <button type="button" onClick={() => setAddOpen(true)} className="btn-cosmic !px-3 !min-h-9 text-xs">
              <PlusIcon size={14} />
              <span>Add Event</span>
            </button>
          </div>

          {dayEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-indigo-400/20 py-8 px-3 text-center">
              <p className="text-xs text-slate-400">Nothing scheduled for this day.</p>
            </div>
          ) : (
            <ul className="space-y-2.5" role="list">
              {dayEvents.map((ev, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] p-3"
                >
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      ev.source === 'reminder'
                        ? 'bg-fuchsia-400'
                        : ev.source === 'deadline'
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                    }`}
                  />
                  <span className="text-sm text-slate-100 break-words">{ev.text}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Stay Consistent Bottom Banner */}
      <section className="glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.45)]">
            <SparklesIcon size={18} />
          </span>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white">Stay consistent!</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {allItems.filter((i) => i.day.startsWith(month)).length} events, reminders &amp; deadlines mapped in {monthLabel}.
            </p>
          </div>
        </div>
        <MiniActivityBars values={weeklyActivity} />
      </section>

      {/* Quick Add Event Modal */}
      <ModalDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={`Add Event — ${formatLongDate(picked)}`}
      >
        <form onSubmit={addEvent} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="cal-title" className="block text-xs font-medium text-slate-300">
              Event Title
            </label>
            <input
              id="cal-title"
              name="title"
              required
              maxLength={200}
              placeholder="Project Sync or Study Session"
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="cal-start" className="block text-xs font-medium text-slate-300">
                Start
              </label>
              <input
                id="cal-start"
                name="start"
                type="time"
                required
                defaultValue="10:00"
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="cal-end" className="block text-xs font-medium text-slate-300">
                End
              </label>
              <input
                id="cal-end"
                name="end"
                type="time"
                required
                defaultValue="11:00"
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="cal-priority" className="block text-xs font-medium text-slate-300">
              Priority
            </label>
            <select
              id="cal-priority"
              name="priority"
              defaultValue="medium"
              className="cosmic-select"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              Save Event
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
