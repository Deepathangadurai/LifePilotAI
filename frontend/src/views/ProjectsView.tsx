import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { apiRequest, type ProjectArea, type ProjectItem } from '../api'
import {
  CalendarIcon,
  EditIcon,
  NavIcon,
  PlusIcon,
  TrashIcon,
} from '../components/Icons'
import { ModalDialog } from '../components/ProgressRing'

type ProjectsViewProps = {
  projects: ProjectItem[]
  defaultArea?: ProjectArea | 'all'
  heading?: string
  onRefresh: () => Promise<void>
}

const AREA_META: Record<string, { label: string; badge: string; gradient: string }> = {
  project: { label: 'Project', badge: 'from-violet-500 to-indigo-600', gradient: 'from-cyan-400 to-blue-600' },
  career: { label: 'Career', badge: 'from-blue-500 to-cyan-500', gradient: 'from-blue-500 to-indigo-500' },
  content: { label: 'Content', badge: 'from-rose-500 to-fuchsia-600', gradient: 'from-rose-500 to-purple-600' },
  earning: { label: 'Earning', badge: 'from-emerald-400 to-teal-600', gradient: 'from-emerald-400 to-cyan-500' },
  blog: { label: 'Blogging', badge: 'from-amber-400 to-orange-500', gradient: 'from-amber-400 to-pink-500' },
}

export default function ProjectsView({
  projects,
  defaultArea = 'all',
  heading = 'Projects',
  onRefresh,
}: ProjectsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all')
  const [areaFilter, setAreaFilter] = useState<string>(defaultArea)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectItem | null>(null)
  const [stepTitle, setStepTitle] = useState('')
  const [error, setError] = useState('')

  const selectedProject = projects.find((p) => p.id === selectedId) ?? null

  const filtered = projects.filter((p) => {
    if (areaFilter !== 'all' && p.area !== areaFilter) return false
    const total = p.steps.length
    const done = p.steps.filter((s) => s.done).length
    const isCompleted = total > 0 && done === total
    if (statusFilter === 'active') return !isCompleted
    if (statusFilter === 'completed') return isCompleted
    return true
  })

  async function runAction(fn: () => Promise<unknown>) {
    setError('')
    try {
      await fn()
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work. Try again.')
    }
  }

  async function submitCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await runAction(() =>
      apiRequest('projects', 'POST', {
        ...d,
        deadline: d.deadline || null,
      })
    )
    form.reset()
    setCreateOpen(false)
  }

  async function submitEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editing) return
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await runAction(() =>
      apiRequest(`projects/${editing.id}`, 'PUT', {
        ...d,
        deadline: d.deadline || null,
      })
    )
    setEditing(null)
  }

  async function addStep(e: FormEvent) {
    e.preventDefault()
    if (!selectedProject || !stepTitle.trim()) return
    const title = stepTitle.trim()
    setStepTitle('')
    await runAction(() =>
      apiRequest(`projects/${selectedProject.id}/steps`, 'POST', { title })
    )
  }

  return (
    <div className="card-grid-region space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-white">{heading}</h1>
          <div className="inline-flex rounded-xl border border-indigo-400/20 bg-[#0a1029] p-1">
            {(
              [
                ['all', 'All Projects'],
                ['active', 'Active'],
                ['completed', 'Completed'],
              ] as const
            ).map(([k, label]) => {
              const active = statusFilter === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStatusFilter(k)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="projects-status-pill"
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
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label="Filter by area"
            className="cosmic-select !w-auto text-xs"
          >
            <option value="all">All Areas</option>
            {Object.entries(AREA_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-cosmic"
          >
            <PlusIcon size={16} />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <section className="glass-card p-8 text-center space-y-3">
          <p className="text-sm text-slate-300">No projects match this filter yet.</p>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-cosmic">
            <PlusIcon size={15} />
            <span>Create First Project</span>
          </button>
        </section>
      ) : (
        <div className="projects-cards-grid">
          <AnimatePresence initial={false}>
            {filtered.map((p) => {
              const meta = AREA_META[p.area] ?? AREA_META.project
              const done = p.steps.filter((s) => s.done).length
              const pct = p.steps.length ? Math.round((done / p.steps.length) * 100) : 0
              const navId =
                p.area === 'career'
                  ? 'career'
                  : p.area === 'content'
                    ? 'youtube'
                    : p.area === 'earning'
                      ? 'earning'
                      : p.area === 'blog'
                        ? 'blogging'
                        : 'projects'

              return (
                <motion.article
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  className="glass-card glass-card-interactive flex flex-col justify-between p-5 space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.badge} text-white shadow-lg`}
                      >
                        <NavIcon id={navId} size={20} />
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="rounded-full border border-indigo-400/20 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                          {meta.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditing(p)}
                          aria-label={`Edit ${p.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                        >
                          <EditIcon size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className="text-left group"
                      >
                        <h2 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                          {p.name}
                        </h2>
                      </button>
                      <p className="text-xs text-slate-400 line-clamp-2 min-h-[2rem]">
                        {p.notes || 'Click to add milestones, steps, and notes.'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="tabular-nums font-bold text-white">{pct}%</span>
                        <span className="text-slate-400 tabular-nums">
                          {done}/{p.steps.length} steps
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                          className={`h-full rounded-full bg-gradient-to-r ${meta.gradient}`}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <CalendarIcon size={13} />
                        <span>{p.deadline ? `Due: ${p.deadline}` : 'No deadline'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                      >
                        Open Steps →
                      </button>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Project Steps & Details Dialog */}
      <ModalDialog
        open={!!selectedProject}
        onClose={() => setSelectedId(null)}
        title={selectedProject?.name ?? 'Project Steps'}
      >
        {selectedProject && (
          <div className="space-y-4">
            {selectedProject.notes && (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300 whitespace-pre-wrap">
                {selectedProject.notes}
              </p>
            )}
            <div className="space-y-2 max-h-60 overflow-y-auto cosmic-scroll pr-1">
              {selectedProject.steps.length === 0 ? (
                <p className="text-sm text-slate-400">No steps yet. Add the first step below.</p>
              ) : (
                selectedProject.steps.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 cursor-pointer hover:border-indigo-400/35"
                  >
                    <input
                      type="checkbox"
                      checked={s.done}
                      onChange={() => void runAction(() => apiRequest(`steps/${s.id}`, 'PATCH'))}
                      className="!h-5 !w-5 shrink-0 accent-cyan-400"
                    />
                    <span
                      className={`text-sm ${
                        s.done ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {s.title}
                    </span>
                  </label>
                ))
              )}
            </div>

            <form onSubmit={addStep} className="flex gap-2">
              <input
                value={stepTitle}
                onChange={(e) => setStepTitle(e.target.value)}
                required
                maxLength={200}
                placeholder="Add next step..."
                aria-label="Next step"
                className="cosmic-input flex-1"
              />
              <button type="submit" className="btn-cosmic shrink-0">
                Add
              </button>
            </form>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  const target = selectedProject
                  setSelectedId(null)
                  setEditing(target)
                }}
                className="btn-ghost text-xs"
              >
                <EditIcon size={14} />
                <span>Edit Project</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Delete “${selectedProject.name}” and all its steps?`)) {
                    const id = selectedProject.id
                    setSelectedId(null)
                    void runAction(() => apiRequest(`projects/${id}`, 'DELETE'))
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
              >
                <TrashIcon size={14} />
                <span>Delete Project</span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Create Project Dialog */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Project or Goal"
      >
        <form onSubmit={submitCreate} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="proj-name" className="block text-xs font-medium text-slate-300">
              Title
            </label>
            <input
              id="proj-name"
              name="name"
              required
              maxLength={200}
              placeholder="LifePilot AI Platform"
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="proj-area" className="block text-xs font-medium text-slate-300">
                Area
              </label>
              <select
                id="proj-area"
                name="area"
                defaultValue={areaFilter === 'all' ? 'project' : areaFilter}
                className="cosmic-select"
              >
                {Object.entries(AREA_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="proj-deadline" className="block text-xs font-medium text-slate-300">
                Deadline (optional)
              </label>
              <input
                id="proj-deadline"
                name="deadline"
                type="date"
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="proj-notes" className="block text-xs font-medium text-slate-300">
              Notes &amp; Links
            </label>
            <textarea
              id="proj-notes"
              name="notes"
              rows={3}
              maxLength={4000}
              placeholder="Key deliverables, links, or success criteria..."
              className="cosmic-textarea"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              Create Project
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Project Dialog */}
      <ModalDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Edit: ${editing?.name ?? ''}`}
      >
        {editing && (
          <form key={editing.id} onSubmit={submitEdit} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="edit-proj-name" className="block text-xs font-medium text-slate-300">
                Title
              </label>
              <input
                id="edit-proj-name"
                name="name"
                required
                maxLength={200}
                defaultValue={editing.name}
                className="cosmic-input"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="edit-proj-area" className="block text-xs font-medium text-slate-300">
                  Area
                </label>
                <select
                  id="edit-proj-area"
                  name="area"
                  defaultValue={editing.area}
                  className="cosmic-select"
                >
                  {Object.entries(AREA_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="edit-proj-deadline" className="block text-xs font-medium text-slate-300">
                  Deadline
                </label>
                <input
                  id="edit-proj-deadline"
                  name="deadline"
                  type="date"
                  defaultValue={editing.deadline}
                  className="cosmic-input [color-scheme:dark]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-proj-notes" className="block text-xs font-medium text-slate-300">
                Notes &amp; Links
              </label>
              <textarea
                id="edit-proj-notes"
                name="notes"
                rows={3}
                maxLength={4000}
                defaultValue={editing.notes}
                className="cosmic-textarea"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="btn-ghost">
                Cancel
              </button>
              <button type="submit" className="btn-cosmic">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  )
}
