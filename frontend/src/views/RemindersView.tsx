import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  apiRequest,
  browserTimezone,
  formatDueRelative,
  type NotificationItem,
  type ReminderItem,
} from '../api'
import { native, syncNative } from '../native'
import {
  ClockIcon,
  EditIcon,
  PlusIcon,
  RemindersIcon,
  TrashIcon,
} from '../components/Icons'
import { ModalDialog, PriorityBadge } from '../components/ProgressRing'

type RemindersViewProps = {
  reminders: ReminderItem[]
  about: string
  onRefresh: () => Promise<void>
}

export default function RemindersView({
  reminders,
  about,
  onRefresh,
}: RemindersViewProps) {
  const [filter, setFilter] = useState<'upcoming' | 'due' | 'repeating' | 'history'>('upcoming')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ReminderItem | undefined>()
  const [history, setHistory] = useState<NotificationItem[]>()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [repeatType, setRepeatType] = useState('none')

  const now = Date.now()
  const dueList = reminders.filter((r) => r.due * 1000 <= now)
  const upcomingList = reminders.filter((r) => r.due * 1000 > now)
  const repeatingList = reminders.filter((r) => r.repeat !== 'none')

  const displayed =
    filter === 'due'
      ? dueList
      : filter === 'repeating'
        ? repeatingList
        : upcomingList

  async function enableNotifications() {
    setError('')
    setNote('')
    try {
      if (native) {
        await syncNative(reminders)
        setNote('Phone reminders are active for this device.')
        return
      }
      const { key } = await apiRequest<{ key: string }>('push/key')
      if (!key || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error('Web push notifications are not configured or supported in this browser.')
      }
      if ((await Notification.requestPermission()) !== 'granted') {
        throw new Error('Allow notifications in your browser settings.')
      }
      await navigator.serviceWorker.register('/sw.js')
      const sw = await navigator.serviceWorker.ready
      const sub = await sw.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      })
      await apiRequest('push/subscribe', 'POST', sub.toJSON())
      setNote('Notifications enabled for this device.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not enable notifications.')
    }
  }

  async function loadHistory() {
    setFilter('history')
    setError('')
    try {
      const items = await apiRequest<NotificationItem[]>('notifications')
      setHistory(items)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load notification history.')
    }
  }

  async function saveReminder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    setError('')
    setNote('')
    try {
      const repeatVal = d.get('repeat') === 'every' ? `every:${d.get('days')}` : d.get('repeat')
      await apiRequest(
        editing ? `reminders/${editing.id}` : 'reminders',
        editing ? 'PUT' : 'POST',
        {
          text: d.get('text'),
          repeat: repeatVal,
          priority: d.get('priority'),
          when: new Date(String(d.get('when'))).toISOString(),
        }
      )
      await apiRequest('profile', 'PUT', { about, timezone: browserTimezone() })
      form.reset()
      setModalOpen(false)
      setEditing(undefined)
      setNote('Reminder saved.')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Choose a date and time in the future.')
    }
  }

  async function snooze(id: number) {
    setError('')
    try {
      await apiRequest(`reminders/${id}/snooze`, 'POST')
      setNote('Snoozed for 10 minutes.')
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not snooze reminder.')
    }
  }

  async function remove(r: ReminderItem) {
    if (!confirm(`Delete reminder “${r.text}”?`)) return
    setError('')
    try {
      await apiRequest(`reminders/${r.id}`, 'DELETE')
      await onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete reminder.')
    }
  }

  function openNew() {
    setEditing(undefined)
    setRepeatType('none')
    setModalOpen(true)
  }

  function openEdit(r: ReminderItem) {
    setEditing(r)
    setRepeatType(r.repeat.startsWith('every:') ? 'every' : r.repeat)
    setModalOpen(true)
  }

  const defaultWhen = editing
    ? new Date(editing.due * 1000 - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : new Date(Date.now() + 3600000 - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-white">Reminders</h1>
          <div className="inline-flex flex-wrap rounded-xl border border-indigo-400/20 bg-[#0a1029] p-1 gap-0.5">
            {(
              [
                ['upcoming', `Upcoming (${upcomingList.length})`],
                ['due', `Due (${dueList.length})`],
                ['repeating', `Repeating (${repeatingList.length})`],
                ['history', 'History'],
              ] as const
            ).map(([k, label]) => {
              const active = filter === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => (k === 'history' ? void loadHistory() : setFilter(k))}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="reminders-tab-pill"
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

        <button type="button" onClick={openNew} className="btn-cosmic self-start sm:self-auto">
          <PlusIcon size={16} />
          <span>New Reminder</span>
        </button>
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

      {/* List or Delivery History */}
      {filter === 'history' ? (
        <section className="glass-card p-5 space-y-3">
          <h2 className="text-base font-bold text-white">Notification Delivery Log</h2>
          {!history ? (
            <p className="text-sm text-slate-400">Loading history…</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-400">No push notifications delivered yet.</p>
          ) : (
            <ul className="space-y-2" role="list">
              {history.map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm"
                >
                  <span className="text-slate-100">{h.text}</span>
                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    <span className="text-slate-400">
                      {new Date(h.at * 1000).toLocaleString()}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        h.ok
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {h.ok ? 'Sent' : 'Failed'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : displayed.length === 0 ? (
        <section className="glass-card p-8 text-center space-y-3">
          <p className="text-sm text-slate-300">
            No {filter === 'due' ? 'due' : filter === 'repeating' ? 'repeating' : 'upcoming'} reminders right now.
          </p>
          <button type="button" onClick={openNew} className="btn-cosmic">
            <PlusIcon size={15} />
            <span>Create Reminder</span>
          </button>
        </section>
      ) : (
        <ul className="space-y-3" role="list">
          <AnimatePresence initial={false}>
            {displayed.map((r) => {
              const isDue = r.due * 1000 <= now
              const iconBg =
                r.priority === 'high'
                  ? 'from-rose-500 to-pink-600'
                  : r.priority === 'low'
                    ? 'from-emerald-400 to-teal-600'
                    : 'from-cyan-400 to-blue-600'

              return (
                <motion.li
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  transition={{ duration: 0.22 }}
                  className="glass-card glass-card-interactive flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${iconBg} text-white shadow-lg`}
                    >
                      <RemindersIcon size={20} />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm sm:text-base font-bold text-white break-words">
                        {r.text}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isDue ? 'text-amber-300 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          <ClockIcon size={13} />
                          <span>{formatDueRelative(r.due)}</span>
                        </span>
                        {r.repeat !== 'none' && (
                          <span className="rounded-full bg-violet-500/18 border border-violet-400/25 px-2 py-0.5 text-[11px] text-violet-200">
                            Repeats: {r.repeat}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <PriorityBadge priority={r.priority} />
                    {r.repeat === 'none' && (
                      <button
                        type="button"
                        onClick={() => void snooze(r.id)}
                        className="btn-ghost !min-h-9 !px-3 text-xs text-cyan-200"
                      >
                        Snooze 10m
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      aria-label={`Edit ${r.text}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-blue-500/20 hover:text-cyan-200"
                    >
                      <EditIcon size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(r)}
                      aria-label={`Delete ${r.text}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* Notification Opt-in Banner */}
      <section className="glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 border-cyan-400/20">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/18 text-cyan-300 border border-cyan-400/30">
            <RemindersIcon size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold text-white">
              Tip: Enable push notifications to receive alerts even when the app is closed.
            </p>
            <p className="text-xs text-slate-400">
              Works with Capacitor Android local alerts and Web Push when configured on the server.
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void enableNotifications()} className="btn-cosmic shrink-0">
          Enable Notifications
        </button>
      </section>

      {/* Add / Edit Reminder Dialog */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(undefined)
        }}
        title={editing ? 'Edit Reminder' : 'New Reminder'}
      >
        <form key={editing?.id ?? 'new'} onSubmit={saveReminder} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="rem-text" className="block text-xs font-medium text-slate-300">
              Reminder Text
            </label>
            <input
              id="rem-text"
              name="text"
              required
              maxLength={200}
              defaultValue={editing?.text}
              placeholder="Study Python for Interview"
              className="cosmic-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="rem-when" className="block text-xs font-medium text-slate-300">
              Date &amp; Time
            </label>
            <input
              id="rem-when"
              name="when"
              type="datetime-local"
              required
              defaultValue={defaultWhen}
              className="cosmic-input [color-scheme:dark]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="rem-repeat" className="block text-xs font-medium text-slate-300">
                Repeat
              </label>
              <select
                id="rem-repeat"
                name="repeat"
                value={repeatType}
                onChange={(e) => setRepeatType(e.target.value)}
                className="cosmic-select"
              >
                <option value="none">Once</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="every">Every N days</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="rem-priority" className="block text-xs font-medium text-slate-300">
                Priority
              </label>
              <select
                id="rem-priority"
                name="priority"
                defaultValue={editing?.priority ?? 'normal'}
                className="cosmic-select"
              >
                <option value="low">Low</option>
                <option value="normal">Medium / Normal</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          {repeatType === 'every' && (
            <div className="space-y-1">
              <label htmlFor="rem-days" className="block text-xs font-medium text-slate-300">
                Repeat every N days
              </label>
              <input
                id="rem-days"
                name="days"
                type="number"
                min={1}
                max={999}
                defaultValue={editing?.repeat.split(':')[1] ?? 2}
                className="cosmic-input"
              />
            </div>
          )}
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
              Save Reminder
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
