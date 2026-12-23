import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  apiRequest,
  localDayISO,
  shiftIsoDay,
  type ProjectItem,
  type RecordItem,
  type ReminderItem,
} from '../api'
import {
  EditIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
  YoutubeIcon,
} from '../components/Icons'
import { ModalDialog } from '../components/ProgressRing'

type YoutubeViewProps = {
  projects: ProjectItem[]
  records: RecordItem[]
  reminders: ReminderItem[]
  version: number
  onRefresh: () => Promise<void>
  onAskAssistant: (prompt: string) => void
}

export default function YoutubeView({
  projects,
  records,
  reminders,
  version,
  onRefresh,
  onAskAssistant,
}: YoutubeViewProps) {
  const [tab, setTab] = useState<'ideas' | 'tracker' | 'calendar'>('ideas')
  const [ideaOpen, setIdeaOpen] = useState(false)
  const [recOpen, setRecOpen] = useState(false)
  const [editingRec, setEditingRec] = useState<RecordItem | null>(null)
  const [monthBlocks, setMonthBlocks] = useState<{ day: string; text: string }[]>([])
  const [error, setError] = useState('')

  const contentProjects = projects.filter((p) => p.area === 'content')
  const contentRecords = records.filter((r) => r.kind === 'content')

  const weekDays = useMemo(() => {
    const today = localDayISO()
    const [y, m, d] = today.split('-').map(Number)
    const dt = new Date(y, (m || 1) - 1, d || 1)
    const offset = (dt.getDay() + 6) % 7
    const monday = shiftIsoDay(today, -offset)
    return Array.from({ length: 7 }, (_, i) => shiftIsoDay(monday, i))
  }, [])

  useEffect(() => {
    const month = localDayISO().slice(0, 7)
    apiRequest<{ day: string; text: string }[]>(`calendar/${month}`)
      .then(setMonthBlocks)
      .catch(() => {})
  }, [version])

  async function run(fn: () => Promise<unknown>) {
    setError('')
    try {
      await fn()
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function saveIdea(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await run(() =>
      apiRequest('projects', 'POST', {
        area: 'content',
        name: d.name,
        notes: d.notes || '',
        deadline: d.deadline || null,
      })
    )
    form.reset()
    setIdeaOpen(false)
  }

  async function saveRecord(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await run(() =>
      apiRequest(
        editingRec ? `records/${editingRec.id}` : 'records',
        editingRec ? 'PUT' : 'POST',
        { ...d, kind: 'content', day: d.day || null }
      )
    )
    form.reset()
    setEditingRec(null)
    setRecOpen(false)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-white">YouTube Manager</h1>
          <div className="inline-flex rounded-xl border border-indigo-400/20 bg-[#0a1029] p-1">
            {(
              [
                ['ideas', 'Ideas & Studio'],
                ['tracker', `Performance (${contentRecords.length})`],
                ['calendar', 'Content Calendar'],
              ] as const
            ).map(([k, label]) => {
              const active = tab === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="yt-tab-pill"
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

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onAskAssistant(
                'Research current trending topics in my niche and suggest 5 YouTube video ideas with hooks and titles.'
              )
            }
            className="btn-ghost"
          >
            <SparklesIcon size={15} className="text-cyan-300" />
            <span>Research Trends</span>
          </button>
          <button type="button" onClick={() => setIdeaOpen(true)} className="btn-cosmic">
            <PlusIcon size={16} />
            <span>New Video Idea</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      {tab === 'ideas' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.45fr_0.9fr] gap-4 items-start">
            {/* Trending Topics */}
            <aside className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Trending Topics</h2>
                <button
                  type="button"
                  onClick={() =>
                    onAskAssistant(
                      'Research trending topics in my niche right now and explain why each is growing.'
                    )
                  }
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
                >
                  Refresh →
                </button>
              </div>
              <ul className="space-y-2" role="list">
                {[
                  { tag: 'AI Workflow Automation', heat: 'High Demand' },
                  { tag: 'Hands-on Project Builds', heat: 'Evergreen' },
                  { tag: 'Beginner Deep-Dives', heat: 'High CTR' },
                  { tag: 'Tool Comparisons & Benchmarks', heat: 'Trending' },
                ].map((topic) => (
                  <li key={topic.tag}>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAssistant(
                          `Generate 3 YouTube video concepts and hooks around "${topic.tag}" tailored to my profile.`
                        )
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left hover:border-cyan-400/40 hover:bg-cyan-500/10"
                    >
                      <span className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                        {topic.tag}
                      </span>
                      <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        {topic.heat}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            {/* Video Ideas & Pipeline */}
            <section className="glass-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Video Ideas &amp; Pipeline</h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {contentProjects.length} active project{contentProjects.length === 1 ? '' : 's'}
                </span>
              </div>

              {contentProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-indigo-400/20 p-7 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 text-white">
                    <YoutubeIcon size={22} />
                  </div>
                  <p className="text-sm text-slate-300">
                    No video ideas added yet. Save an idea or click a trend to brainstorm with AI!
                  </p>
                  <button type="button" onClick={() => setIdeaOpen(true)} className="btn-cosmic">
                    <PlusIcon size={15} />
                    <span>Add Video Idea</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {contentProjects.map((p) => {
                    const done = p.steps.filter((s) => s.done).length
                    const pct = p.steps.length ? Math.round((done / p.steps.length) * 100) : 0
                    return (
                      <article
                        key={p.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white">
                              <YoutubeIcon size={18} />
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-bold text-white text-sm sm:text-base truncate">
                                {p.name}
                              </h3>
                              <p className="text-xs text-slate-400 truncate">
                                {p.notes || 'Ready for scripting & filming'}
                                {p.deadline ? ` • Due ${p.deadline}` : ''}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAskAssistant(
                                `Write a compelling YouTube video hook, outline, and 3 title variations for: "${p.name}". Notes: ${p.notes}`
                              )
                            }
                            className="btn-cosmic !min-h-8 !px-3 text-xs shrink-0"
                          >
                            Use This Idea →
                          </button>
                        </div>

                        {p.steps.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-xs text-slate-400">
                              <span>Checklist progress</span>
                              <span className="tabular-nums text-white font-semibold">{pct}%</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {p.steps.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => void run(() => apiRequest(`steps/${s.id}`, 'PATCH'))}
                                  className={`rounded-full px-2.5 py-1 text-xs font-medium border ${
                                    s.done
                                      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200 line-through'
                                      : 'border-white/10 bg-white/[0.04] text-slate-300'
                                  }`}
                                >
                                  {s.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Right Quick Creator Tools */}
            <aside className="glass-card p-5 space-y-3">
              <h2 className="text-base font-bold text-white">Quick Tools</h2>
              <p className="text-xs text-slate-400">
                Launch AI workflows tailored to your channel &amp; profile.
              </p>
              {[
                {
                  title: 'Generate Script',
                  desc: 'Full intro hook, pacing & CTA outline',
                  prompt:
                    'Help me write a high-retention YouTube script outline for my next video. Ask my topic or use my current content projects.',
                },
                {
                  title: 'Create Title & Hooks',
                  desc: 'High-CTR title & first 30s hook ideas',
                  prompt:
                    'Brainstorm 10 clickable, honest YouTube titles and opening hooks based on my niche and recent content projects.',
                },
                {
                  title: 'Design Thumbnail Concept',
                  desc: 'Visual layout & text overlay suggestions',
                  prompt:
                    'Suggest 3 clear, high-contrast YouTube thumbnail concepts (composition, focal subject, and 2-3 word text) for my next video.',
                },
              ].map((tool) => (
                <button
                  key={tool.title}
                  type="button"
                  onClick={() => onAskAssistant(tool.prompt)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3.5 text-left transition-colors hover:border-cyan-400/40 hover:bg-cyan-500/10"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    <SparklesIcon size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{tool.title}</p>
                    <p className="text-xs text-slate-400 truncate">{tool.desc}</p>
                  </div>
                </button>
              ))}
            </aside>
          </div>

          {/* Inline Content Calendar Strip */}
          <section className="glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-white">Content Calendar (This Week)</h2>
              <button
                type="button"
                onClick={() => setTab('calendar')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                Expand →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {weekDays.map((d) => {
                const dt = new Date(d + 'T00:00:00')
                const isToday = d === localDayISO()
                const count =
                  monthBlocks.filter((b) => b.day === d).length +
                  contentProjects.filter((p) => p.deadline === d).length
                return (
                  <div
                    key={d}
                    className={`rounded-xl border px-3 py-2 text-center ${
                      isToday
                        ? 'border-cyan-400/50 bg-blue-600/20 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300'
                    }`}
                  >
                    <p className="text-[11px] text-slate-400">
                      {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                    </p>
                    <p className="tabular-nums text-sm font-bold">{dt.getDate()}</p>
                    {count > 0 && (
                      <p className="text-[10px] text-cyan-300 mt-0.5 tabular-nums">{count} item{count > 1 ? 's' : ''}</p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'tracker' && (
        <section className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Content &amp; Performance Log</h2>
              <p className="text-xs text-slate-400">Track published videos, stages, and view counts.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingRec(null)
                setRecOpen(true)
              }}
              className="btn-cosmic"
            >
              <PlusIcon size={15} />
              <span>Log Video / Post</span>
            </button>
          </div>
          {contentRecords.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No content records logged yet.</p>
          ) : (
            <ul className="space-y-2.5" role="list">
              {contentRecords.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold text-white text-sm sm:text-base">{r.title}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      {r.status && (
                        <span className="rounded-full bg-fuchsia-500/20 border border-fuchsia-400/30 px-2.5 py-0.5 text-fuchsia-200 font-medium">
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
                        setEditingRec(r)
                        setRecOpen(true)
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
      )}

      {tab === 'calendar' && (
        <section className="glass-card p-5 space-y-4">
          <h2 className="text-base font-bold text-white">This Week&apos;s Content &amp; Schedule Strip</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {weekDays.map((d) => {
              const dt = new Date(d + 'T00:00:00')
              const isToday = d === localDayISO()
              const dayItems = [
                ...monthBlocks.filter((b) => b.day === d).map((b) => b.text),
                ...contentProjects.filter((p) => p.deadline === d).map((p) => `Due: ${p.name}`),
                ...reminders
                  .filter((r) => localDayISO(new Date(r.due * 1000)) === d)
                  .map((r) => r.text),
              ]
              return (
                <div
                  key={d}
                  className={`rounded-2xl border p-3 space-y-2 ${
                    isToday
                      ? 'border-cyan-400/50 bg-blue-600/20'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">
                      {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span className="tabular-nums text-sm font-bold text-white">
                      {dt.getDate()}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayItems.length === 0 ? (
                      <p className="text-[11px] text-slate-500">Open slot</p>
                    ) : (
                      dayItems.slice(0, 3).map((txt, idx) => (
                        <p key={idx} className="truncate rounded-md bg-white/5 px-2 py-1 text-[11px] text-cyan-200">
                          {txt}
                        </p>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* New Idea Modal */}
      <ModalDialog open={ideaOpen} onClose={() => setIdeaOpen(false)} title="New Video Idea">
        <form onSubmit={saveIdea} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="yt-idea-name" className="block text-xs font-medium text-slate-300">
              Video Title / Concept
            </label>
            <input
              id="yt-idea-name"
              name="name"
              required
              maxLength={200}
              placeholder="Top 10 AI Tools You Must Try"
              className="cosmic-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="yt-idea-date" className="block text-xs font-medium text-slate-300">
              Target Publish Date (optional)
            </label>
            <input
              id="yt-idea-date"
              name="deadline"
              type="date"
              className="cosmic-input [color-scheme:dark]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="yt-idea-notes" className="block text-xs font-medium text-slate-300">
              Hook &amp; Notes
            </label>
            <textarea
              id="yt-idea-notes"
              name="notes"
              rows={3}
              maxLength={4000}
              placeholder="Angle, target audience, keywords..."
              className="cosmic-textarea"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIdeaOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              Save Idea
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Log Content Performance Modal */}
      <ModalDialog
        open={recOpen}
        onClose={() => {
          setRecOpen(false)
          setEditingRec(null)
        }}
        title={editingRec ? 'Edit Content Log' : 'Log Video or Post'}
      >
        <form key={editingRec?.id ?? 'new'} onSubmit={saveRecord} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="yt-rec-title" className="block text-xs font-medium text-slate-300">
              Video or Post Title
            </label>
            <input
              id="yt-rec-title"
              name="title"
              required
              maxLength={200}
              defaultValue={editingRec?.title}
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="yt-rec-status" className="block text-xs font-medium text-slate-300">
                Stage or Views
              </label>
              <input
                id="yt-rec-status"
                name="status"
                maxLength={100}
                defaultValue={editingRec?.status}
                placeholder="Published • 2.4k views"
                className="cosmic-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="yt-rec-day" className="block text-xs font-medium text-slate-300">
                Date
              </label>
              <input
                id="yt-rec-day"
                name="day"
                type="date"
                defaultValue={editingRec?.day}
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="yt-rec-notes" className="block text-xs font-medium text-slate-300">
              Link or Notes
            </label>
            <input
              id="yt-rec-notes"
              name="notes"
              maxLength={1000}
              defaultValue={editingRec?.notes}
              className="cosmic-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setRecOpen(false)
                setEditingRec(null)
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
