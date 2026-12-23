import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  apiRequest,
  browserTimezone,
  formatLongDate,
  localDayISO,
  shiftIsoDay,
  type DayData,
  type MemoryItem,
  type ProjectItem,
  type RecordItem,
} from '../api'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
  MemoryIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/Icons'
import { ModalDialog, ProgressRing } from '../components/ProgressRing'
import ProjectsView from './ProjectsView'

export function EarningView({
  projects,
  records,
  onRefresh,
  onAskAssistant,
}: {
  projects: ProjectItem[]
  records: RecordItem[]
  onRefresh: () => Promise<void>
  onAskAssistant: (prompt: string) => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<RecordItem | null>(null)
  const [error, setError] = useState('')
  const earningRecords = records.filter((r) => r.kind === 'earning')

  async function run(fn: () => Promise<unknown>) {
    setError('')
    try {
      await fn()
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function saveRec(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await run(() =>
      apiRequest(
        editing ? `records/${editing.id}` : 'records',
        editing ? 'PUT' : 'POST',
        { ...d, kind: 'earning', day: d.day || null }
      )
    )
    form.reset()
    setEditing(null)
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Online Earning</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Track freelance opportunities, income milestones, and practical skills.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onAskAssistant(
                'Suggest realistic online earning options with skills, free tools, steps, challenges and scam warnings.'
              )
            }
            className="btn-ghost"
          >
            <SparklesIcon size={15} className="text-cyan-300" />
            <span>Explore AI Ideas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
            className="btn-cosmic"
          >
            <PlusIcon size={15} />
            <span>Log Opportunity</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      <section className="glass-card p-5 space-y-3">
        <h2 className="text-base font-bold text-white">Tracked Opportunities &amp; Income</h2>
        {earningRecords.length === 0 ? (
          <p className="py-5 text-sm text-slate-400">No earning opportunities logged yet.</p>
        ) : (
          <ul className="space-y-2.5" role="list">
            {earningRecords.map((r) => (
              <li
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-bold text-white text-sm sm:text-base">{r.title}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    {r.status && (
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-emerald-200 font-medium">
                        {r.status}
                      </span>
                    )}
                    {r.day && <span>{r.day}</span>}
                    {r.notes && <span className="truncate max-w-md">{r.notes}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(r)
                      setModalOpen(true)
                    }}
                    aria-label={`Edit ${r.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-blue-500/20 hover:text-cyan-200"
                  >
                    <EditIcon size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete “${r.title}”?`)) {
                        void run(() => apiRequest(`records/${r.id}`, 'DELETE'))
                      }
                    }}
                    aria-label={`Delete ${r.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ProjectsView
        projects={projects}
        defaultArea="earning"
        heading="Earning Projects"
        onRefresh={onRefresh}
      />

      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        title={editing ? 'Edit Opportunity' : 'Log Earning Opportunity'}
      >
        <form key={editing?.id ?? 'new'} onSubmit={saveRec} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="earn-title" className="block text-xs font-medium text-slate-300">
              Opportunity
            </label>
            <input
              id="earn-title"
              name="title"
              required
              maxLength={200}
              defaultValue={editing?.title}
              placeholder="Freelance API Integration"
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="earn-status" className="block text-xs font-medium text-slate-300">
                Stage or Amount
              </label>
              <input
                id="earn-status"
                name="status"
                maxLength={100}
                defaultValue={editing?.status}
                placeholder="Pitched / $250"
                className="cosmic-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="earn-day" className="block text-xs font-medium text-slate-300">
                Date
              </label>
              <input
                id="earn-day"
                name="day"
                type="date"
                defaultValue={editing?.day}
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="earn-notes" className="block text-xs font-medium text-slate-300">
              Notes or Link
            </label>
            <input
              id="earn-notes"
              name="notes"
              maxLength={1000}
              defaultValue={editing?.notes}
              className="cosmic-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false)
                setEditing(null)
              }}
              className="btn-ghost"
            >
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              Save
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}

export function BloggingView({
  projects,
  onRefresh,
  onAskAssistant,
}: {
  projects: ProjectItem[]
  onRefresh: () => Promise<void>
  onAskAssistant: (prompt: string) => void
}) {
  return (
    <div className="space-y-5">
      <div className="glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Blogging Studio</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Research topics, outline posts, and manage drafts from start to publish.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAssistant(
              'Help me with a blog post: research trending topics and keywords in my niche, then create a detailed outline.'
            )
          }
          className="btn-cosmic shrink-0"
        >
          <SparklesIcon size={15} />
          <span>AI Blog Assistant</span>
        </button>
      </div>

      <ProjectsView
        projects={projects}
        defaultArea="blog"
        heading="Blog Drafts & Series"
        onRefresh={onRefresh}
      />
    </div>
  )
}

export function MemoryView({
  about,
  memories,
  onRefresh,
}: {
  about: string
  memories: MemoryItem[]
  onRefresh: () => Promise<void>
}) {
  const [aboutText, setAboutText] = useState(about)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [editingMem, setEditingMem] = useState<MemoryItem | null>(null)
  const [memText, setMemText] = useState('')

  useEffect(() => {
    setAboutText(about)
  }, [about])

  async function saveAbout(e: FormEvent) {
    e.preventDefault()
    setNote('')
    setError('')
    try {
      await apiRequest('profile', 'PUT', {
        about: aboutText,
        timezone: browserTimezone(),
      })
      setNote('Profile context saved.')
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save profile.')
    }
  }

  async function saveMemory(e: FormEvent) {
    e.preventDefault()
    if (!editingMem || !memText.trim()) return
    setNote('')
    setError('')
    try {
      await apiRequest(`memories/${editingMem.id}`, 'PUT', { text: memText.trim() })
      setEditingMem(null)
      setNote('Memory updated.')
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update memory.')
    }
  }

  async function forget(m: MemoryItem) {
    if (!confirm(`Forget memory: “${m.text}”?`)) return
    setError('')
    try {
      await apiRequest(`memories/${m.id}`, 'DELETE')
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove memory.')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Memory &amp; Personal Context</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          What LifePilot knows about your routine, preferences, and lasting facts.
        </p>
      </div>

      {note && (
        <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-200">
          {note}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      <div className="split-workspace-grid">
        <section className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Saved Memories</h2>
            <span className="text-xs text-slate-400 tabular-nums">{memories.length} items</span>
          </div>
          {memories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-indigo-400/20 p-8 text-center space-y-2">
              <MemoryIcon size={24} className="mx-auto text-cyan-300" />
              <p className="text-sm text-slate-300">No memories stored yet.</p>
              <p className="text-xs text-slate-400">
                Tell the AI Assistant “Remember that I study best in the mornings” to store lasting preferences.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5" role="list">
              {memories.map((m) => (
                <motion.li
                  key={m.id}
                  layout
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
                >
                  <p className="text-sm text-slate-100 break-words leading-relaxed">{m.text}</p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMem(m)
                        setMemText(m.text)
                      }}
                      aria-label="Edit memory"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-300 hover:bg-blue-500/20 hover:text-cyan-200"
                    >
                      <EditIcon size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void forget(m)}
                      aria-label="Forget memory"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
        </section>

        <aside className="glass-card p-5 space-y-3">
          <h2 className="text-base font-bold text-white">About You</h2>
          <p className="text-xs text-slate-400">
            Routine, schedule constraints, goals, and preferred motivation style.
          </p>
          <form onSubmit={saveAbout} className="space-y-3">
            <textarea
              value={aboutText}
              onChange={(e) => setAboutText(e.target.value)}
              rows={7}
              maxLength={2000}
              aria-label="About you"
              placeholder="Your daily routine, commitments, learning goals, and preferences..."
              className="cosmic-textarea"
            />
            <button type="submit" className="btn-cosmic w-full">
              Save Context
            </button>
          </form>
        </aside>
      </div>

      <ModalDialog
        open={!!editingMem}
        onClose={() => setEditingMem(null)}
        title="Edit Memory"
      >
        <form onSubmit={saveMemory} className="space-y-3">
          <textarea
            value={memText}
            onChange={(e) => setMemText(e.target.value)}
            rows={4}
            required
            maxLength={500}
            aria-label="Memory text"
            className="cosmic-textarea"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingMem(null)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              Update
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}

export function DailyReviewView({ version }: { version: number }) {
  const [day, setDay] = useState(localDayISO)
  const [data, setData] = useState<DayData>()
  const [notes, setNotes] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const load = () =>
    apiRequest<DayData>(`days/${day}`)
      .then((d) => {
        setData(d)
        setNotes(d.notes)
        setError('')
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load review.'))

  useEffect(() => {
    setNote('')
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, version])

  async function save(e: FormEvent) {
    e.preventDefault()
    setNote('')
    setError('')
    try {
      await apiRequest(`days/${day}/review`, 'PUT', { notes })
      setNote('Daily review saved.')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save review.')
    }
  }

  const pct = (c?: { done: number; total: number }) =>
    c && c.total ? Math.round((c.done / c.total) * 100) : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Daily Review</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Reflect on wins, blockers, energy, and adjustments for tomorrow.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDay((d) => shiftIsoDay(d, -1))}
            aria-label="Previous day"
            className="btn-ghost !px-2.5"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <span className="text-sm font-semibold text-white">{formatLongDate(day)}</span>
          <button
            type="button"
            onClick={() => setDay((d) => shiftIsoDay(d, 1))}
            aria-label="Next day"
            className="btn-ghost !px-2.5"
          >
            <ChevronRightIcon size={16} />
          </button>
        </div>
      </div>

      {note && (
        <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-200">
          {note}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'This Day', stat: data?.today, accent: 'cyan' as const },
          { label: 'Last 7 Days', stat: data?.week, accent: 'violet' as const },
          { label: 'Last 30 Days', stat: data?.month, accent: 'emerald' as const },
        ].map((item) => (
          <div key={item.label} className="glass-card p-5 flex items-center gap-4">
            <ProgressRing
              percent={pct(item.stat)}
              size={84}
              stroke={8}
              accent={item.accent}
              label={item.label}
            />
            <div>
              <p className="text-xs text-slate-400">{item.label}</p>
              <p className="text-base font-bold text-white tabular-nums">
                {item.stat?.total
                  ? `${item.stat.done} of ${item.stat.total}`
                  : 'Nothing planned'}
              </p>
            </div>
          </div>
        ))}
      </div>

      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            'What went well today?',
            'What slowed me down?',
            'Energy level (1–10): ',
            'Top priority tomorrow: ',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setNotes((n) => (n ? `${n}\n${prompt}` : prompt))}
              className="rounded-full border border-indigo-400/25 bg-white/[0.04] px-3 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/15"
            >
              + {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={save} className="space-y-3">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={7}
            maxLength={2000}
            aria-label="Daily reflection notes"
            placeholder="What did you finish or miss? Any blockers? How was your energy? What should change tomorrow?"
            className="cosmic-textarea"
          />
          <div className="flex justify-end">
            <button type="submit" className="btn-cosmic">
              Save Review
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
