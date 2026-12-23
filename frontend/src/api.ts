export type NavId =
  | 'dashboard'
  | 'assistant'
  | 'planner'
  | 'calendar'
  | 'reminders'
  | 'career'
  | 'projects'
  | 'youtube'
  | 'earning'
  | 'blogging'
  | 'memory'
  | 'review'
  | 'settings'

export type TaskItem = {
  id: number
  title: string
  done: boolean
}

export type MemoryItem = {
  id: number
  text: string
}

export type ReminderItem = {
  id: number
  text: string
  due: number
  repeat: string
  priority: 'low' | 'normal' | 'high' | string
}

export type StateData = {
  about: string
  memories: MemoryItem[]
  reminders: ReminderItem[]
}

export type BlockItem = {
  id: number
  start: string
  end: string
  title: string
  priority: 'high' | 'medium' | 'low' | string
  status: 'planned' | 'done' | 'skipped' | string
}

export type CountStat = {
  done: number
  total: number
}

export type DayData = {
  blocks: BlockItem[]
  notes: string
  today: CountStat
  week: CountStat
  month: CountStat
}

export type ProjectStep = {
  id: number
  title: string
  done: boolean
}

export type ProjectArea = 'project' | 'career' | 'content' | 'earning' | 'blog'

export type ProjectItem = {
  id: number
  area: ProjectArea | string
  name: string
  notes: string
  deadline: string
  steps: ProjectStep[]
}

export type RecordKind = 'job' | 'content' | 'earning'

export type RecordItem = {
  id: number
  kind: RecordKind | string
  title: string
  status: string
  day: string
  notes: string
}

export type NotificationItem = {
  id: number
  text: string
  at: number
  ok: boolean
}

export type CalendarEventItem = {
  day: string
  text: string
  source?: 'block' | 'reminder' | 'deadline'
}

export type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

export type OrbStatus = 'idle' | 'thinking' | 'listening' | 'error'

export type NavItemMeta = {
  id: NavId
  label: string
  shortLabel: string
  group: 'core' | 'growth' | 'system'
}

export const NAV_ITEMS: NavItemMeta[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', group: 'core' },
  { id: 'assistant', label: 'AI Assistant', shortLabel: 'Assistant', group: 'core' },
  { id: 'planner', label: 'Daily Planner', shortLabel: 'Planner', group: 'core' },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', group: 'core' },
  { id: 'reminders', label: 'Reminders', shortLabel: 'Reminders', group: 'core' },
  { id: 'career', label: 'Career Manager', shortLabel: 'Career', group: 'growth' },
  { id: 'projects', label: 'Projects', shortLabel: 'Projects', group: 'growth' },
  { id: 'youtube', label: 'YouTube Manager', shortLabel: 'YouTube', group: 'growth' },
  { id: 'earning', label: 'Online Earning', shortLabel: 'Earning', group: 'growth' },
  { id: 'blogging', label: 'Blogging', shortLabel: 'Blogging', group: 'growth' },
  { id: 'memory', label: 'Memory', shortLabel: 'Memory', group: 'system' },
  { id: 'review', label: 'Daily Review', shortLabel: 'Review', group: 'system' },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', group: 'system' },
]

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  body?: object,
  onUnauthorized?: () => void
): Promise<T> {
  const res = await fetch('/api/' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && path !== 'login' && onUnauthorized) {
    onUnauthorized()
  }
  if (!res.ok) {
    const msg =
      typeof data?.detail === 'string'
        ? data.detail
        : 'Something went wrong. Please check your details and try again.'
    throw new ApiError(msg, res.status)
  }
  return data as T
}

export const localDayISO = (d = new Date()) => d.toLocaleDateString('en-CA')

export const formatLongDate = (isoDay: string) => {
  const [y, m, d] = isoDay.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const formatWeekday = (isoDay: string) => {
  const [y, m, d] = isoDay.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  return dt.toLocaleDateString('en-US', { weekday: 'long' })
}

export const getGreeting = (hour = new Date().getHours()) => {
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

export const blockMinutes = (start: string, end: string) => {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
  return Math.max(0, toMin(end) - toMin(start))
}

export const shiftIsoDay = (isoDay: string, delta: number) => {
  const [y, m, d] = isoDay.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + delta)
  return localDayISO(dt)
}

export const browserTimezone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

export const formatDueRelative = (unixSec: number) => {
  const ms = unixSec * 1000
  const now = Date.now()
  const dt = new Date(ms)
  const sameDay = dt.toDateString() === new Date().toDateString()
  const tomorrow = new Date(now + 86400000)
  const isTomorrow = dt.toDateString() === tomorrow.toDateString()
  const timeStr = dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if (ms <= now) return `Due • ${dt.toLocaleDateString([], { month: 'short', day: 'numeric' })} • ${timeStr}`
  if (sameDay) return `Today • ${timeStr}`
  if (isTomorrow) return `Tomorrow • ${timeStr}`
  return `${dt.toLocaleDateString([], { month: 'short', day: 'numeric' })} • ${timeStr}`
}
