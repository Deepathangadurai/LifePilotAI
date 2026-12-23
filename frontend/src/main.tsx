import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import './index.css'
import {
  apiRequest,
  browserTimezone,
  localDayISO,
  type BlockItem,
  type DayData,
  type NavId,
  type OrbStatus,
  type ProjectItem,
  type RecordItem,
  type StateData,
  type TaskItem,
} from './api'
import { clearNative, syncNative } from './native'
import AppShell from './components/AppShell'
import AuthView from './views/AuthView'
import DashboardView from './views/DashboardView'
import AssistantView from './views/AssistantView'
import PlannerView from './views/PlannerView'
import CalendarView from './views/CalendarView'
import RemindersView from './views/RemindersView'
import ProjectsView from './views/ProjectsView'
import CareerView from './views/CareerView'
import YoutubeView from './views/YoutubeView'
import {
  BloggingView,
  DailyReviewView,
  EarningView,
  MemoryView,
} from './views/AreaModules'
import SettingsView from './views/SettingsView'

function App() {
  const [name, setName] = useState('')
  const [authChecked, setAuthChecked] = useState(false)
  const [active, setActive] = useState<NavId>('dashboard')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [version, setVersion] = useState(0)

  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [stateData, setStateData] = useState<StateData>({
    about: '',
    memories: [],
    reminders: [],
  })
  const [todayData, setTodayData] = useState<DayData>()
  const [projects, setProjects] = useState<ProjectItem[]>([])
  const [records, setRecords] = useState<RecordItem[]>([])
  const [pendingPrompt, setPendingPrompt] = useState('')

  const handleUnauthorized = useCallback(() => {
    setName('')
  }, [])

  const syncAll = useCallback(async () => {
    const today = localDayISO()
    const [tList, st, dayRes, projRes, recRes] = await Promise.all([
      apiRequest<TaskItem[]>('tasks', 'GET', undefined, handleUnauthorized),
      apiRequest<StateData>('state', 'GET', undefined, handleUnauthorized),
      apiRequest<DayData>(`days/${today}`, 'GET', undefined, handleUnauthorized),
      apiRequest<ProjectItem[]>('projects', 'GET', undefined, handleUnauthorized),
      apiRequest<RecordItem[]>('records', 'GET', undefined, handleUnauthorized),
    ])
    setTasks(tList)
    setStateData(st)
    setTodayData(dayRes)
    setProjects(projRes)
    setRecords(recRes)
    setVersion((v) => v + 1)
    syncNative(st.reminders).catch(() => {})
  }, [handleUnauthorized])

  useEffect(() => {
    const onNetwork = () => setOnline(navigator.onLine)
    addEventListener('online', onNetwork)
    addEventListener('offline', onNetwork)
    navigator.serviceWorker?.register('/sw.js').catch(() => {})
    return () => {
      removeEventListener('online', onNetwork)
      removeEventListener('offline', onNetwork)
    }
  }, [])

  useEffect(() => {
    apiRequest<{ name: string }>('me')
      .then(async (u) => {
        setName(u.name)
        await syncAll()
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true))
  }, [syncAll])

  async function handleSignedIn(userName: string) {
    setName(userName)
    setBusy(true)
    try {
      await syncAll()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load workspace.')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    setBusy(true)
    try {
      await (await navigator.serviceWorker?.getRegistration())?.pushManager
        .getSubscription()
        .then((s) => s?.unsubscribe())
      await apiRequest('logout', 'POST')
      await clearNative()
      setName('')
      setTasks([])
      setProjects([])
      setRecords([])
      setStateData({ about: '', memories: [], reminders: [] })
      setActive('dashboard')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not log out cleanly.')
    } finally {
      setBusy(false)
    }
  }

  function navigateTo(id: NavId) {
    setActive(id)
    setError('')
    const main = document.getElementById('main-content')
    main?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function askAssistant(prompt: string) {
    setPendingPrompt(prompt)
    navigateTo('assistant')
  }

  async function addTask(title: string) {
    setError('')
    const created = await apiRequest<TaskItem>('tasks', 'POST', { title }, handleUnauthorized)
    setTasks((prev) => [...prev, created])
  }

  async function toggleTask(task: TaskItem) {
    setError('')
    const updated = await apiRequest<TaskItem>(
      `tasks/${task.id}`,
      'PATCH',
      { done: !task.done },
      handleUnauthorized
    )
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
  }

  async function deleteTask(task: TaskItem) {
    setError('')
    await apiRequest(`tasks/${task.id}`, 'DELETE', undefined, handleUnauthorized)
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
  }

  async function toggleBlock(block: BlockItem) {
    setError('')
    await apiRequest(
      `blocks/${block.id}`,
      'PATCH',
      { status: block.status === 'done' ? 'planned' : 'done' },
      handleUnauthorized
    )
    await syncAll()
  }

  async function saveOnboarding(about: string) {
    await apiRequest('profile', 'PUT', { about, timezone: browserTimezone() }, handleUnauthorized)
    await syncAll()
  }

  async function snoozeReminder(id: number) {
    try {
      await apiRequest(`reminders/${id}/snooze`, 'POST', undefined, handleUnauthorized)
      await syncAll()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not snooze reminder.')
    }
  }

  const orbStatus: OrbStatus = error ? 'error' : busy ? 'thinking' : 'idle'

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Loading LifePilot AI…</p>
        </div>
      </div>
    )
  }

  if (!name) {
    return <AuthView onSuccess={(n) => void handleSignedIn(n)} onBusyChange={setBusy} />
  }

  return (
    <AppShell
      active={active}
      onNavigate={navigateTo}
      userName={name}
      orbStatus={orbStatus}
      online={online}
      error={error}
      onClearError={() => setError('')}
      onLogout={() => void handleLogout()}
      tasks={tasks}
      blocks={todayData?.blocks ?? []}
      reminders={stateData.reminders}
      projects={projects}
      records={records}
      memories={stateData.memories}
      onSnoozeReminder={(id) => void snoozeReminder(id)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {active === 'dashboard' && (
            <DashboardView
              userName={name}
              orbStatus={orbStatus}
              tasks={tasks}
              dayData={todayData}
              reminders={stateData.reminders}
              projects={projects}
              about={stateData.about}
              onNavigate={navigateTo}
              onAskAssistant={askAssistant}
              onAddTask={addTask}
              onToggleTask={toggleTask}
              onDeleteTask={deleteTask}
              onToggleBlock={toggleBlock}
              onSaveOnboarding={saveOnboarding}
            />
          )}

          {active === 'assistant' && (
            <AssistantView
              userName={name}
              pendingPrompt={pendingPrompt}
              onConsumedPrompt={() => setPendingPrompt('')}
              onSyncAll={syncAll}
            />
          )}

          {active === 'planner' && (
            <PlannerView
              version={version}
              onChanged={() => void syncAll()}
              onAskAssistant={askAssistant}
            />
          )}

          {active === 'calendar' && (
            <CalendarView
              version={version}
              reminders={stateData.reminders}
              projects={projects}
              onChanged={() => void syncAll()}
            />
          )}

          {active === 'reminders' && (
            <RemindersView
              reminders={stateData.reminders}
              about={stateData.about}
              onRefresh={syncAll}
            />
          )}

          {active === 'projects' && (
            <ProjectsView
              projects={projects}
              defaultArea="all"
              heading="Projects"
              onRefresh={syncAll}
            />
          )}

          {active === 'career' && (
            <CareerView
              projects={projects}
              records={records}
              onRefresh={syncAll}
              onAskAssistant={askAssistant}
            />
          )}

          {active === 'youtube' && (
            <YoutubeView
              projects={projects}
              records={records}
              reminders={stateData.reminders}
              version={version}
              onRefresh={syncAll}
              onAskAssistant={askAssistant}
            />
          )}

          {active === 'earning' && (
            <EarningView
              projects={projects}
              records={records}
              onRefresh={syncAll}
              onAskAssistant={askAssistant}
            />
          )}

          {active === 'blogging' && (
            <BloggingView
              projects={projects}
              onRefresh={syncAll}
              onAskAssistant={askAssistant}
            />
          )}

          {active === 'memory' && (
            <MemoryView
              about={stateData.about}
              memories={stateData.memories}
              onRefresh={syncAll}
            />
          )}

          {active === 'review' && <DailyReviewView version={version} />}

          {active === 'settings' && (
            <SettingsView
              userName={name}
              about={stateData.about}
              reminders={stateData.reminders}
              onUpdatedName={setName}
              onRefresh={syncAll}
              onLogout={() => void handleLogout()}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>
)
