import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { apiRequest, type ProjectItem, type RecordItem } from '../api'
import {
  CareerIcon,
  CheckIcon,
  EditIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
  UploadIcon,
} from '../components/Icons'
import { ModalDialog, ProgressRing } from '../components/ProgressRing'

type CareerViewProps = {
  projects: ProjectItem[]
  records: RecordItem[]
  onRefresh: () => Promise<void>
  onAskAssistant: (prompt: string) => void
}

export default function CareerView({
  projects,
  records,
  onRefresh,
  onAskAssistant,
}: CareerViewProps) {
  const [tab, setTab] = useState<'roadmap' | 'jobs' | 'resume'>('roadmap')
  const [goalOpen, setGoalOpen] = useState(false)
  const [jobModalOpen, setJobModalOpen] = useState(false)
  const [editingJob, setEditingJob] = useState<RecordItem | null>(null)
  const [stepInput, setStepInput] = useState('')
  const [resumeReply, setResumeReply] = useState('')
  const [resumeBusy, setResumeBusy] = useState(false)
  const [error, setError] = useState('')

  const careerProjects = projects.filter((p) => p.area === 'career')
  const [selectedGoalId, setSelectedGoalId] = useState<number | null>(null)
  const activeGoal =
    careerProjects.find((p) => p.id === selectedGoalId) ?? careerProjects[0] ?? null

  const jobRecords = records.filter((r) => r.kind === 'job')

  const totalSteps = activeGoal?.steps.length ?? 0
  const doneSteps = activeGoal?.steps.filter((s) => s.done).length ?? 0
  const pct = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0
  const nextStep = activeGoal?.steps.find((s) => !s.done)

  async function run(fn: () => Promise<unknown>) {
    setError('')
    try {
      await fn()
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function createCareerGoal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await run(() =>
      apiRequest('projects', 'POST', {
        area: 'career',
        name: d.name,
        notes: d.notes || '',
        deadline: d.deadline || null,
      })
    )
    form.reset()
    setGoalOpen(false)
  }

  async function addMilestone(e: FormEvent) {
    e.preventDefault()
    if (!activeGoal || !stepInput.trim()) return
    const title = stepInput.trim()
    setStepInput('')
    await run(() => apiRequest(`projects/${activeGoal.id}/steps`, 'POST', { title }))
  }

  async function saveJob(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    await run(() =>
      apiRequest(
        editingJob ? `records/${editingJob.id}` : 'records',
        editingJob ? 'PUT' : 'POST',
        { ...d, kind: 'job', day: d.day || null }
      )
    )
    form.reset()
    setEditingJob(null)
    setJobModalOpen(false)
  }

  async function uploadResume(file?: File) {
    if (!file) return
    setResumeBusy(true)
    setResumeReply('')
    setError('')
    try {
      const r = await fetch('/api/resume', {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'text/plain' },
        body: file,
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) {
        throw new Error(
          typeof data?.detail === 'string' ? data.detail : 'Could not review that file.'
        )
      }
      setResumeReply(data.reply || 'Review complete.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Resume review failed.')
    } finally {
      setResumeBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-white">Career Manager</h1>
          <div className="inline-flex rounded-xl border border-indigo-400/20 bg-[#0a1029] p-1">
            {(
              [
                ['roadmap', 'Roadmap'],
                ['jobs', `Jobs (${jobRecords.length})`],
                ['resume', 'Resume AI'],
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
                      layoutId="career-tab-pill"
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
                'Help with my career: find skill gaps, then suggest a learning plan, practice or interview preparation.'
              )
            }
            className="btn-ghost"
          >
            <SparklesIcon size={15} className="text-cyan-300" />
            <span>AI Career Coach</span>
          </button>
          <button type="button" onClick={() => setGoalOpen(true)} className="btn-cosmic">
            <PlusIcon size={16} />
            <span>Set Goal</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      {tab === 'roadmap' && (
        <div className="space-y-5">
          {!activeGoal ? (
            <section className="glass-card p-8 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg">
                <CareerIcon size={26} />
              </div>
              <h2 className="text-lg font-bold text-white">Define Your Career North Star</h2>
              <p className="mx-auto max-w-md text-sm text-slate-400">
                Create a career goal (e.g. AI/ML Engineer or Full-Stack Lead) and track your learning path step by step.
              </p>
              <button type="button" onClick={() => setGoalOpen(true)} className="btn-cosmic">
                <PlusIcon size={16} />
                <span>Set Career Goal</span>
              </button>
            </section>
          ) : (
            <>
              {careerProjects.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {careerProjects.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGoalId(g.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                        g.id === activeGoal.id
                          ? 'border-cyan-400/50 bg-blue-600/30 text-white'
                          : 'border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              )}

              {/* 3 Top Bento Cards matching screenshot */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-card p-5 flex flex-col items-center justify-center text-center space-y-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-[0_0_24px_rgba(53,214,245,0.45)]">
                    <CareerIcon size={26} />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-cyan-300 uppercase tracking-wider">Target Role</p>
                    <h2 className="text-lg font-bold text-white mt-0.5">{activeGoal.name}</h2>
                  </div>
                </div>

                <div className="glass-card p-5 flex items-center gap-4">
                  <ProgressRing percent={pct} size={92} stroke={8} label="Learning progress" />
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">Your Learning Progress</p>
                    <p className="text-base font-bold text-white">
                      {pct >= 75 ? 'Almost ready!' : 'Keep going!'}
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {doneSteps} of {totalSteps} milestones done
                    </p>
                  </div>
                </div>

                <div className="glass-card p-5 flex flex-col justify-between space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Next Milestone
                  </p>
                  <p className="text-base font-bold text-white">
                    {nextStep ? nextStep.title : 'All current steps completed!'}
                  </p>
                  <p className="text-xs text-cyan-300">
                    {activeGoal.deadline ? `Target date: ${activeGoal.deadline}` : 'Add more roadmap steps below'}
                  </p>
                </div>
              </div>

              {/* Connected Learning Path Stepper */}
              <section className="glass-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-white">Learning Path</h2>
                  <form onSubmit={addMilestone} className="flex gap-2 w-full sm:w-auto">
                    <input
                      value={stepInput}
                      onChange={(e) => setStepInput(e.target.value)}
                      required
                      maxLength={200}
                      placeholder="Add skill or milestone..."
                      aria-label="Add learning path milestone"
                      className="cosmic-input sm:w-64"
                    />
                    <button type="submit" className="btn-cosmic shrink-0">
                      Add
                    </button>
                  </form>
                </div>

                {activeGoal.steps.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">
                    Add your roadmap milestones above (e.g., Python, DSA, Machine Learning, Deep Learning, LLMs).
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    {activeGoal.steps.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => void run(() => apiRequest(`steps/${s.id}`, 'PATCH'))}
                        className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                          s.done
                            ? 'border-cyan-400/40 bg-gradient-to-r from-blue-600/20 to-cyan-500/15 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-indigo-400/35'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            s.done
                              ? 'bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-[0_0_16px_rgba(53,214,245,0.55)]'
                              : 'border border-indigo-400/35 bg-[#0b122e] text-slate-400'
                          }`}
                        >
                          {s.done ? <CheckIcon size={14} /> : idx + 1}
                        </span>
                        <span className={`text-sm font-semibold break-words ${s.done ? 'text-white' : ''}`}>
                          {s.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {tab === 'jobs' && (
        <section className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Job Applications &amp; Interviews</h2>
              <p className="text-xs text-slate-400">Track roles, stages, and interview notes.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingJob(null)
                setJobModalOpen(true)
              }}
              className="btn-cosmic"
            >
              <PlusIcon size={15} />
              <span>Add Application</span>
            </button>
          </div>

          {jobRecords.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No job applications tracked yet.
            </p>
          ) : (
            <ul className="space-y-2.5" role="list">
              {jobRecords.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold text-white text-sm sm:text-base">{r.title}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      {r.status && (
                        <span className="rounded-full bg-blue-500/20 border border-blue-400/30 px-2.5 py-0.5 text-cyan-200 font-medium">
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
                        setEditingJob(r)
                        setJobModalOpen(true)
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

      {tab === 'resume' && (
        <section className="glass-card p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">AI Resume Review</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Upload a PDF or text resume (up to 2 MB) to get strengths, skill gaps, and tailored rewrites.
            </p>
          </div>
          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-indigo-400/30 bg-white/[0.025] p-8 text-center cursor-pointer hover:border-cyan-400/55 hover:bg-cyan-500/5 transition-colors">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 text-cyan-300">
              <UploadIcon size={22} />
            </span>
            <span className="text-sm font-semibold text-white">
              {resumeBusy ? 'Reviewing your resume…' : 'Choose PDF, TXT, or Markdown file'}
            </span>
            <span className="text-xs text-slate-400">Text is sent to your configured AI provider</span>
            <input
              type="file"
              accept=".pdf,.txt,.md"
              disabled={resumeBusy}
              onChange={(e) => void uploadResume(e.target.files?.[0])}
              className="sr-only"
            />
          </label>
          {resumeReply && (
            <div className="rounded-2xl border border-indigo-400/20 bg-white/[0.04] p-4 text-sm text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
              {resumeReply}
            </div>
          )}
        </section>
      )}

      {/* Set Career Goal Dialog */}
      <ModalDialog open={goalOpen} onClose={() => setGoalOpen(false)} title="Set Career Goal">
        <form onSubmit={createCareerGoal} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="career-goal-name" className="block text-xs font-medium text-slate-300">
              Target Role or Track
            </label>
            <input
              id="career-goal-name"
              name="name"
              required
              maxLength={200}
              placeholder="AI / ML Engineer"
              className="cosmic-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="career-goal-deadline" className="block text-xs font-medium text-slate-300">
              Target Date (optional)
            </label>
            <input
              id="career-goal-deadline"
              name="deadline"
              type="date"
              className="cosmic-input [color-scheme:dark]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="career-goal-notes" className="block text-xs font-medium text-slate-300">
              Focus Areas
            </label>
            <textarea
              id="career-goal-notes"
              name="notes"
              rows={3}
              maxLength={4000}
              placeholder="Skills, portfolio projects, target companies..."
              className="cosmic-textarea"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setGoalOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" className="btn-cosmic">
              Create Goal
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Add / Edit Job Dialog */}
      <ModalDialog
        open={jobModalOpen}
        onClose={() => {
          setJobModalOpen(false)
          setEditingJob(null)
        }}
        title={editingJob ? 'Edit Application' : 'Add Job Application'}
      >
        <form key={editingJob?.id ?? 'new'} onSubmit={saveJob} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="job-title" className="block text-xs font-medium text-slate-300">
              Company &amp; Role
            </label>
            <input
              id="job-title"
              name="title"
              required
              maxLength={200}
              defaultValue={editingJob?.title}
              placeholder="Acme AI — ML Engineer"
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="job-status" className="block text-xs font-medium text-slate-300">
                Stage
              </label>
              <input
                id="job-status"
                name="status"
                maxLength={100}
                defaultValue={editingJob?.status}
                placeholder="Applied / Interview"
                className="cosmic-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="job-day" className="block text-xs font-medium text-slate-300">
                Date
              </label>
              <input
                id="job-day"
                name="day"
                type="date"
                defaultValue={editingJob?.day}
                className="cosmic-input [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="job-notes" className="block text-xs font-medium text-slate-300">
              Notes or Link
            </label>
            <input
              id="job-notes"
              name="notes"
              maxLength={1000}
              defaultValue={editingJob?.notes}
              placeholder="https://... or prep notes"
              className="cosmic-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setJobModalOpen(false)
                setEditingJob(null)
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
