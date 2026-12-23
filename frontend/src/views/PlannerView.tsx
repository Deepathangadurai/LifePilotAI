import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  apiRequest,
  blockMinutes,
  formatLongDate,
  localDayISO,
  shiftIsoDay,
  type BlockItem,
  type DayData,
} from '../api'
import {
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/Icons'
import { ModalDialog, PriorityBadge, ProgressRing } from '../components/ProgressRing'

type PlannerViewProps = {
  version: number
  onChanged: () => void
  onAskAssistant: (prompt: string) => void
}

export default function PlannerView({
  version,
  onChanged,
  onAskAssistant,
}: PlannerViewProps) {
  const [day, setDay] = useState(localDayISO)
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today')
  const [data, setData] = useState<(DayData & { day: string }) | undefined>()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<BlockItem | undefined>()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const load = () =>
    apiRequest<DayData>(`days/${day}`)
      .then((d) => {
        setData({ ...d, day })
        setError('')
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load schedule.'))

  useEffect(() => {
    setEditing(undefined)
    setNote('')
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, version])

  async function act(path: string, method: 'PATCH' | 'DELETE' | 'POST' | 'PUT', body?: object) {
    setError('')
    try {
      await apiRequest(path, method, body)
      await load()
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update schedule.')
    }
  }

  async function submitBlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setError('')
    try {
      await apiRequest(
        editing ? `blocks/${editing.id}` : `days/${day}/blocks`,
        editing ? 'PUT' : 'POST',
        body
      )
      setModalOpen(false)
      setEditing(undefined)
      form.reset()
      await load()
      onChanged()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Check the times: end must be after start.'
      )
    }
  }

  async function carryOver() {
    setError('')
    try {
      const res = await apiRequest<{ moved: number; left: number }>(`days/${day}/carry`, 'POST')
      setNote(
        `Moved ${res.moved} unfinished block${res.moved === 1 ? '' : 's'} to the next day.${
          res.left ? ` ${res.left} overlapped and stayed.` : ''
        }`
      )
      await load()
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not carry over activities.')
    }
  }

  const stat =
    data?.day === day
      ? period === 'today'
        ? data.today
        : period === 'week'
          ? data.week
          : data.month
      : { done: 0, total: 0 }
  const pct = stat.total ? Math.round((stat.done / stat.total) * 100) : 0

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-white">Daily Planner</h1>
          <div className="inline-flex rounded-xl border border-indigo-400/20 bg-[#0a1029] p-1">
            {(
              [
                ['today', 'Today'],
                ['week', 'This Week'],
                ['month', 'This Month'],
              ] as const
            ).map(([k, label]) => {
              const active = period === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPeriod(k)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="planner-period-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDay((d) => shiftIsoDay(d, -1))}
            aria-label="Previous day"
            className="btn-ghost !px-2.5"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <div className="flex items-center gap-2 rounded-xl border border-indigo-400/20 bg-[#0a1029] px-3 py-1.5">
            <CalendarIcon size={15} className="text-cyan-300 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
              {formatLongDate(day)}
            </span>
            <input
              type="date"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              aria-label="Pick schedule date"
              className="w-6 cursor-pointer bg-transparent text-xs text-transparent focus:outline-none [color-scheme:dark]"
              title="Jump to date"
            />
          </div>
          <button
            type="button"
            onClick={() => setDay((d) => shiftIsoDay(d, 1))}
            aria-label="Next day"
            className="btn-ghost !px-2.5"
          >
            <ChevronRightIcon size={16} />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(undefined)
              setModalOpen(true)
            }}
            className="btn-cosmic"
          >
            <PlusIcon size={16} />
            <span>Add Activity</span>
          </button>
        </div>
      </div>

      {note && (
        <p role="status" className="rounded-xl border border-cyan-400/30 bg-cyan-500/12 px-4 py-2.5 text-sm text-cyan-200">
          {note}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      {/* Main Split Workspace: Timeline + Insights */}
      <div className="split-workspace-grid">
        {/* Left Timeline */}
        <section className="glass-card p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Timeline Schedule</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {data?.blocks.length ?? 0} scheduled block{(data?.blocks.length ?? 0) === 1 ? '' : 's'}
            </span>
          </div>

          {!data || data.day !== day ? (
            <p role="status" className="py-8 text-center text-sm text-slate-400">
              Loading schedule…
            </p>
          ) : data.blocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-indigo-400/25 py-10 px-4 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Nothing planned for {formatLongDate(day)}.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(undefined)
                    setModalOpen(true)
                  }}
                  className="btn-cosmic"
                >
                  <PlusIcon size={15} />
                  <span>Add Activity</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAskAssistant(`Plan my schedule for ${day} realistically with breaks.`)}
                  className="btn-ghost"
                >
                  <SparklesIcon size={15} className="text-cyan-300" />
                  <span>Let AI Plan Day</span>
                </button>
              </div>
            </div>
          ) : (
            <ul className="relative space-y-3" role="list">
              <AnimatePresence initial={false}>
                {data.blocks.map((b) => {
                  const isDone = b.status === 'done'
                  const isSkipped = b.status === 'skipped'
                  const mins = blockMinutes(b.start, b.end)
                  return (
                    <motion.li
                      key={b.id}
                      layout
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      transition={{ duration: 0.24 }}
                      className="group relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4 hover:border-indigo-400/35"
                    >
                      {/* Time Spine */}
                      <div className="flex items-center gap-3 sm:w-28 shrink-0">
                        <span
                          className={`flex h-3 w-3 shrink-0 rounded-full ring-4 ${
                            isDone
                              ? 'bg-emerald-400 ring-emerald-400/20'
                              : isSkipped
                                ? 'bg-amber-400 ring-amber-400/20'
                                : 'bg-cyan-400 ring-cyan-400/25'
                          }`}
                        />
                        <div className="tabular-nums leading-tight">
                          <p className="text-sm font-bold text-white">{b.start}</p>
                          <p className="text-[11px] text-slate-400">
                            {b.end} • {mins}m
                          </p>
                        </div>
                      </div>

                      {/* Activity Title & Badges */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <p
                          className={`font-semibold text-sm sm:text-base break-words ${
                            isDone
                              ? 'line-through text-slate-400'
                              : isSkipped
                                ? 'text-slate-500'
                                : 'text-white'
                          }`}
                        >
                          {b.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <PriorityBadge priority={b.priority} />
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isDone
                                ? 'bg-emerald-500/18 text-emerald-300'
                                : isSkipped
                                  ? 'bg-slate-500/20 text-slate-300'
                                  : 'bg-blue-500/18 text-cyan-200'
                            }`}
                          >
                            {isDone ? 'Completed' : isSkipped ? 'Skipped' : 'Planned'}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void act(`blocks/${b.id}`, 'PATCH', {
                              status: isDone ? 'planned' : 'done',
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            isDone
                              ? 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                              : 'bg-white/[0.06] text-slate-200 hover:bg-emerald-500/20 hover:text-emerald-200'
                          }`}
                        >
                          <CheckIcon size={13} />
                          <span>{isDone ? 'Undo' : 'Done'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void act(`blocks/${b.id}`, 'PATCH', {
                              status: isSkipped ? 'planned' : 'skipped',
                            })
                          }
                          className="rounded-xl bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10"
                        >
                          {isSkipped ? 'Restore' : 'Skip'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${b.title}`}
                          onClick={() => {
                            setEditing(b)
                            setModalOpen(true)
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-slate-300 hover:bg-blue-500/20 hover:text-cyan-200"
                        >
                          <EditIcon size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${b.title}`}
                          onClick={() => {
                            if (confirm(`Delete “${b.title}”?`)) {
                              void act(`blocks/${b.id}`, 'DELETE')
                            }
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {/* Right Plan Insight & Quick Actions */}
        <aside className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Plan Insight</h2>
            <p className="text-sm text-slate-300">
              {stat.total === 0
                ? 'Add activities or generate an AI plan to track completion.'
                : pct >= 70
                  ? "You're on track! Strong consistency across your plan."
                  : `${pct}% of your ${period === 'today' ? "day's" : period === 'week' ? "week's" : "month's"} plan completed.`}
            </p>
            <div className="flex flex-col items-center justify-center py-2">
              <ProgressRing
                percent={pct}
                size={122}
                stroke={10}
                label="Plan progress"
                sublabel={`${stat.done}/${stat.total} done`}
                accent="cyan"
              />
            </div>
          </div>

          <div className="glass-card p-5 space-y-2.5">
            <h2 className="text-base font-bold text-white pb-1">Quick Actions</h2>
            <button
              type="button"
              onClick={() => {
                setEditing(undefined)
                setModalOpen(true)
              }}
              className="btn-ghost w-full justify-start"
            >
              <PlusIcon size={16} className="text-cyan-300" />
              <span>Add Activity</span>
            </button>
            <button
              type="button"
              onClick={() => void carryOver()}
              className="btn-ghost w-full justify-start"
            >
              <CalendarIcon size={16} className="text-indigo-300" />
              <span>Move Unfinished to Next Day</span>
            </button>
            <button
              type="button"
              onClick={() => onAskAssistant(`Plan my day for ${day}. Balance focus work and short breaks.`)}
              className="btn-cosmic w-full justify-start"
            >
              <SparklesIcon size={16} />
              <span>Get AI Plan</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Add / Edit Block Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(undefined)
        }}
        title={editing ? 'Edit Activity' : 'Add Activity'}
      >
        <form key={editing?.id ?? 'new'} onSubmit={submitBlock} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="block-title" className="block text-xs font-medium text-slate-300">
              Activity Name
            </label>
            <input
              id="block-title"
              name="title"
              required
              maxLength={200}
              defaultValue={editing?.title}
              placeholder="Deep Work: Machine Learning"
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="block-start" className="block text-xs font-medium text-slate-300">
                Start Time
              </label>
              <input
                id="block-start"
                name="start"
                type="time"
                required
                defaultValue={editing?.start ?? '09:00'}
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="block-end" className="block text-xs font-medium text-slate-300">
                End Time
              </label>
              <input
                id="block-end"
                name="end"
                type="time"
                required
                defaultValue={editing?.end ?? '10:00'}
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="block-priority" className="block text-xs font-medium text-slate-300">
              Priority
            </label>
            <select
              id="block-priority"
              name="priority"
              defaultValue={editing?.priority ?? 'medium'}
              className="cosmic-select"
            >
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false)
                setEditing(undefined)
              }}
              className="btn-ghost"
            >
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              {editing ? 'Save Changes' : 'Add Activity'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
