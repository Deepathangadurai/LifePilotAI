import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  formatDueRelative,
  formatLongDate,
  formatWeekday,
  getGreeting,
  localDayISO,
  type BlockItem,
  type DayData,
  type NavId,
  type OrbStatus,
  type ProjectItem,
  type ReminderItem,
  type TaskItem,
} from '../api'
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  PlusIcon,
  RemindersIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/Icons'
import LifePilotOrb from '../components/LifePilotOrb'
import { PriorityBadge, ProgressRing } from '../components/ProgressRing'

type DashboardViewProps = {
  userName: string
  orbStatus: OrbStatus
  tasks: TaskItem[]
  dayData?: DayData
  reminders: ReminderItem[]
  projects: ProjectItem[]
  about: string
  onNavigate: (id: NavId) => void
  onAskAssistant: (prompt: string) => void
  onAddTask: (title: string) => Promise<void>
  onToggleTask: (task: TaskItem) => Promise<void>
  onDeleteTask: (task: TaskItem) => Promise<void>
  onToggleBlock: (block: BlockItem) => Promise<void>
  onSaveOnboarding: (aboutText: string) => Promise<void>
}

const ONBOARDING_QUESTIONS = [
  'Where do you live, and what do you study or do for work?',
  'When do you usually wake up and sleep?',
  'What are your fixed work, college or other commitments?',
  'When are you free, and when do you focus best?',
  'What goals matter to you right now?',
  'What are your interests?',
  'How should I plan and motivate you? Which language do you prefer?',
]

export default function DashboardView({
  userName,
  orbStatus,
  tasks,
  dayData,
  reminders,
  projects,
  about,
  onNavigate,
  onAskAssistant,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onToggleBlock,
  onSaveOnboarding,
}: DashboardViewProps) {
  const [newTask, setNewTask] = useState('')
  const [adding, setAdding] = useState(false)
  const [onboardStep, setOnboardStep] = useState(0)
  const [onboardAnswers, setOnboardAnswers] = useState<string[]>([])
  const [onboardInput, setOnboardInput] = useState('')
  const [onboardDismissed, setOnboardDismissed] = useState(false)

  const todayIso = localDayISO()
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => t.done).length
  const pendingTasks = totalTasks - completedTasks

  const blocks = dayData?.blocks ?? []
  const doneBlocks = blocks.filter((b) => b.status === 'done').length
  const combinedTotal = totalTasks + blocks.length
  const combinedDone = completedTasks + doneBlocks
  const progressPct = combinedTotal ? Math.round((combinedDone / combinedTotal) * 100) : 0

  const nextBlock = blocks.find((b) => b.status === 'planned') ?? blocks[0]
  const nextReminder = [...reminders].sort((a, b) => a.due - b.due)[0]
  const activeProject = projects.find((p) => p.steps.some((s) => !s.done)) ?? projects[0]

  const smartSuggestion = pendingTasks > 0
    ? `Start by clearing "${tasks.find((t) => !t.done)?.title}" — or ask LifePilot to sequence your ${pendingTasks} pending tasks.`
    : activeProject
      ? `Focus on "${activeProject.name}" today — ${activeProject.steps.filter((s) => !s.done).length} steps left to reach your milestone.`
      : 'You have a clean slate! Ask LifePilot to plan a balanced schedule for today.'

  async function submitTask(e: FormEvent) {
    e.preventDefault()
    const title = newTask.trim()
    if (!title) return
    setAdding(true)
    try {
      await onAddTask(title)
      setNewTask('')
    } finally {
      setAdding(false)
    }
  }

  async function finishOnboarding(list: string[]) {
    const compiled = list
      .map((ans, idx) => ans && `${ONBOARDING_QUESTIONS[idx]} ${ans}`)
      .filter(Boolean)
      .join('\n')
    if (compiled) {
      await onSaveOnboarding(compiled)
    }
    setOnboardDismissed(true)
  }

  function advanceOnboarding(value: string) {
    const next = [...onboardAnswers]
    next[onboardStep] = value.trim().slice(0, 180)
    setOnboardAnswers(next)
    setOnboardInput('')
    if (onboardStep + 1 < ONBOARDING_QUESTIONS.length) {
      setOnboardStep(onboardStep + 1)
    } else {
      void finishOnboarding(next)
    }
  }

  return (
    <div className="bento-region space-y-5">
      {/* Greeting Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {getGreeting()}, <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">{userName}</span>!
          </h1>
          <p className="text-sm sm:text-base text-slate-300">
            Let&apos;s make today productive, focused, and balanced.
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto rounded-2xl border border-indigo-400/18 bg-white/[0.04] px-4 py-2 text-right">
          <CalendarIcon size={17} className="text-cyan-300 shrink-0" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">{formatLongDate(todayIso)}</p>
            <p className="text-xs text-slate-400">{formatWeekday(todayIso)}</p>
          </div>
        </div>
      </motion.div>

      {/* Optional First-Time Onboarding Card */}
      <AnimatePresence>
        {!about && !onboardDismissed && (
          <motion.section
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="glass-card border-cyan-400/30 p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SparklesIcon size={17} className="text-cyan-300" />
                <h2 className="text-sm sm:text-base font-semibold text-white">
                  Personalize LifePilot ({onboardStep + 1} of {ONBOARDING_QUESTIONS.length})
                </h2>
              </div>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                  style={{ width: `${((onboardStep + 1) / ONBOARDING_QUESTIONS.length) * 100}%` }}
                />
              </div>
            </div>
            <p className="text-sm text-slate-200">{ONBOARDING_QUESTIONS[onboardStep]}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                advanceOnboarding(onboardInput)
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                value={onboardInput}
                onChange={(e) => setOnboardInput(e.target.value)}
                maxLength={180}
                placeholder="Optional answer..."
                aria-label={ONBOARDING_QUESTIONS[onboardStep]}
                className="cosmic-input flex-1"
              />
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn-cosmic">
                  {onboardStep + 1 < ONBOARDING_QUESTIONS.length ? 'Next' : 'Finish'}
                </button>
                <button
                  type="button"
                  onClick={() => advanceOnboarding('')}
                  className="btn-ghost"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => void finishOnboarding(onboardAnswers)}
                  className="btn-ghost"
                >
                  Finish later
                </button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Main Hero Bento: AI Companion + Today's Overview */}
      <div className="bento-overview-grid">
        {/* Hero AI Mascot Card */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="glass-card glass-card-interactive relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between min-h-[20rem]"
        >
          {/* Inner radial plasma spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/3 h-64 w-64 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #2f6bff, #7c4dff 55%, transparent 75%)' }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-5 my-auto py-2">
            <LifePilotOrb
              size="lg"
              status={orbStatus}
              onClick={() => onNavigate('assistant')}
            />
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-4 max-w-xs">
              <div className="rounded-2xl rounded-bl-sm border border-cyan-400/25 bg-[#0b1334]/85 px-4 py-3.5 shadow-[0_12px_32px_rgba(6,12,35,0.65)]">
                <p className="text-base font-bold text-white">I&apos;m your LifePilot!</p>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Ready to help you plan your day, track projects, and reach your goals today?
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="btn-cosmic w-full sm:w-auto"
              >
                <span>Chat with LifePilot</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </div>
        </motion.section>

        {/* Right: Today's Overview & Progress Ring */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="glass-card p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Today&apos;s Overview</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              Details →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                label: 'Total Tasks',
                value: totalTasks,
                gradient: 'from-cyan-400 to-blue-600',
                glow: 'shadow-cyan-500/20',
                nav: 'dashboard' as NavId,
              },
              {
                label: 'Completed',
                value: completedTasks,
                gradient: 'from-emerald-400 to-teal-600',
                glow: 'shadow-emerald-500/20',
                nav: 'dashboard' as NavId,
              },
              {
                label: 'Pending',
                value: pendingTasks,
                gradient: 'from-amber-400 to-orange-500',
                glow: 'shadow-amber-500/20',
                nav: 'planner' as NavId,
              },
              {
                label: 'Reminders',
                value: reminders.length,
                gradient: 'from-violet-400 to-fuchsia-600',
                glow: 'shadow-violet-500/20',
                nav: 'reminders' as NavId,
              },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={() => onNavigate(stat.nav)}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-3 text-left transition-colors hover:border-indigo-400/35 hover:bg-white/[0.06]"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${stat.gradient} text-xs font-bold text-white shadow-lg ${stat.glow}`}
                >
                  {stat.value}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs text-slate-400">{stat.label}</p>
                  <p className="tabular-nums text-sm font-bold text-white">{stat.value}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-indigo-400/15 bg-white/[0.03] p-3.5">
            <ProgressRing percent={progressPct} size={82} stroke={8} label="Daily progress" />
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-slate-400">Your Progress</p>
              <p className="text-sm font-bold text-white">
                {progressPct >= 75
                  ? 'Great momentum! Keep going'
                  : progressPct > 0
                    ? 'Steady progress today'
                    : 'Ready when you are!'}
              </p>
              <p className="text-xs text-slate-400 tabular-nums">
                {combinedDone} of {combinedTotal} items completed
              </p>
            </div>
          </div>
        </motion.section>
      </div>

      {/* Bottom 3-Column Bento Row: Schedule, AI Suggestions, Next Reminder */}
      <div className="bento-three-grid">
        {/* Today's Schedule */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14 }}
          className="glass-card glass-card-interactive p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">Today&apos;s Schedule</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              <span>View All</span>
              <ArrowRightIcon size={13} />
            </button>
          </div>
          {blocks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-indigo-400/20 p-4 text-center space-y-2">
              <p className="text-xs text-slate-400">No time blocks scheduled yet for today.</p>
              <button
                type="button"
                onClick={() => onAskAssistant('Plan my day realistically and save my schedule.')}
                className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
              >
                + Ask AI to plan today
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {blocks.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => void onToggleBlock(b)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        b.status === 'done'
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-300'
                          : 'border-indigo-400/40 text-transparent'
                      }`}
                    >
                      <CheckIcon size={12} />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          b.status === 'done' ? 'line-through text-slate-500' : 'text-white'
                        }`}
                      >
                        {b.title}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {b.start} – {b.end}
                      </p>
                    </div>
                  </button>
                  <PriorityBadge priority={b.priority} />
                </div>
              ))}
              {nextBlock && blocks.length > 3 && (
                <p className="text-xs text-slate-400 pl-1">
                  +{blocks.length - 3} more in Daily Planner
                </p>
              )}
            </div>
          )}
        </motion.section>

        {/* AI Suggestions Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18 }}
          className="glass-card glass-card-interactive p-4 sm:p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300 border border-amber-400/30">
                <SparklesIcon size={14} />
              </span>
              <h2 className="text-sm font-bold text-white">AI Suggestions</h2>
            </div>
            <button
              type="button"
              onClick={() => onAskAssistant('What should I focus on right now and why?')}
              aria-label="Ask AI for focus suggestions"
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              Ask AI →
            </button>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">{smartSuggestion}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onAskAssistant('What should I focus on now? Give up to three focused suggestions.')}
              className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
            >
              Prioritize my day
            </button>
            <button
              type="button"
              onClick={() => onAskAssistant('Summarise my progress this week and any gaps.')}
              className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200 hover:bg-violet-500/20"
            >
              Weekly pulse
            </button>
          </div>
        </motion.section>

        {/* Next Reminder Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22 }}
          className="glass-card glass-card-interactive p-4 sm:p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                <RemindersIcon size={14} />
              </span>
              <h2 className="text-sm font-bold text-white">Next Reminder</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              All ({reminders.length}) →
            </button>
          </div>
          {nextReminder ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-white">{nextReminder.text}</p>
                <PriorityBadge priority={nextReminder.priority} />
              </div>
              <p className="flex items-center gap-1.5 text-xs text-cyan-200">
                <ClockIcon size={13} />
                <span>{formatDueRelative(nextReminder.due)}</span>
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-indigo-400/20 p-4 text-center space-y-2">
              <p className="text-xs text-slate-400">No active reminders set.</p>
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
              >
                + Add a reminder
              </button>
            </div>
          )}
        </motion.section>
      </div>

      {/* Interactive Quick Tasks Checklist */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25 }}
        className="glass-card p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">Quick Tasks</h2>
            <p className="text-xs text-slate-400">
              {pendingTasks
                ? `${pendingTasks} task${pendingTasks === 1 ? '' : 's'} remaining today`
                : 'All caught up! Add your next task below.'}
            </p>
          </div>
          <form onSubmit={submitTask} className="flex w-full sm:w-auto sm:min-w-[22rem] gap-2">
            <input
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              maxLength={200}
              required
              placeholder="What needs doing next?"
              aria-label="New task"
              className="cosmic-input flex-1"
            />
            <button type="submit" disabled={adding} className="btn-cosmic shrink-0">
              <PlusIcon size={16} />
              <span>Add Task</span>
            </button>
          </form>
        </div>

        {tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-indigo-400/20 py-6 text-center text-sm text-slate-400">
            No tasks yet. Add one above or ask LifePilot to create tasks for your day.
          </p>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5" role="list">
            <AnimatePresence initial={false}>
              {tasks.map((t) => (
                <motion.li
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.96 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 hover:border-indigo-400/30"
                >
                  <label className="flex flex-1 items-center gap-3 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() => void onToggleTask(t)}
                      className="!h-5 !w-5 shrink-0 rounded accent-cyan-400 cursor-pointer"
                    />
                    <span
                      className={`text-sm break-words min-w-0 transition-colors ${
                        t.done ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {t.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Delete task ${t.title}`}
                    onClick={() => {
                      if (confirm(`Delete “${t.title}”?`)) void onDeleteTask(t)
                    }}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <TrashIcon size={15} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </motion.section>
    </div>
  )
}
