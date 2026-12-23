import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  apiRequest,
  browserTimezone,
  type NotificationItem,
  type ReminderItem,
} from '../api'
import { native, syncNative } from '../native'
import {
  LogOutIcon,
  RemindersIcon,
  SettingsIcon,
  ShieldIcon,
  TrashIcon,
} from '../components/Icons'

type SettingsViewProps = {
  userName: string
  about: string
  reminders: ReminderItem[]
  onUpdatedName: (name: string) => void
  onRefresh: () => Promise<void>
  onLogout: () => void
}

const COMMON_TIMEZONES = Array.from(
  new Set([
    browserTimezone(),
    'Asia/Kolkata',
    'UTC',
    'America/New_York',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Berlin',
    'Asia/Singapore',
    'Asia/Tokyo',
  ])
)

export default function SettingsView({
  userName,
  about,
  reminders,
  onUpdatedName,
  onRefresh,
  onLogout,
}: SettingsViewProps) {
  const [section, setSection] = useState<'profile' | 'notifications' | 'security' | 'danger'>(
    'profile'
  )
  const [timezone, setTimezone] = useState(browserTimezone)
  const [nameInput, setNameInput] = useState(userName)
  const [history, setHistory] = useState<NotificationItem[]>()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const initials = (userName.trim().slice(0, 2) || 'LP').toUpperCase()

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setNote('')
    setError('')
    try {
      await apiRequest('account', 'PUT', {
        name: nameInput.trim(),
        password: '',
        new_password: '',
      })
      await apiRequest('profile', 'PUT', {
        about,
        timezone,
      })
      onUpdatedName(nameInput.trim())
      setNote('Profile & timezone saved.')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.')
    }
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    setNote('')
    setError('')
    try {
      await apiRequest('account', 'PUT', {
        name: userName,
        password: d.password,
        new_password: d.new_password,
      })
      form.reset()
      setNote('Password updated. Other sessions have been signed out.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.')
    }
  }

  async function deleteAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = Object.fromEntries(new FormData(form))
    setNote('')
    setError('')
    try {
      await apiRequest('account/delete', 'POST', { password: d.password })
      location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password is incorrect.')
    }
  }

  async function enablePush() {
    setNote('')
    setError('')
    try {
      if (native) {
        await syncNative(reminders)
        setNote('Phone reminders are enabled.')
        return
      }
      const { key } = await apiRequest<{ key: string }>('push/key')
      if (!key || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error('Push notifications are not available in this browser.')
      }
      if ((await Notification.requestPermission()) !== 'granted') {
        throw new Error('Allow notifications in browser settings.')
      }
      await navigator.serviceWorker.register('/sw.js')
      const sw = await navigator.serviceWorker.ready
      const sub = await sw.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      })
      await apiRequest('push/subscribe', 'POST', sub.toJSON())
      setNote('Push notifications enabled for this device.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enable notifications.')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Settings</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Manage your personal profile, notifications, security, and workspace preferences.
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

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
        {/* Left Settings Sub-Menu */}
        <nav
          aria-label="Settings sections"
          className="glass-card p-2.5 flex lg:flex-col gap-1 overflow-x-auto"
        >
          {(
            [
              ['profile', 'Profile', SettingsIcon],
              ['notifications', 'Notifications', RemindersIcon],
              ['security', 'Security', ShieldIcon],
              ['danger', 'Delete Account', TrashIcon],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = section === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSection(id)
                  setError('')
                  setNote('')
                  if (id === 'notifications' && !history) {
                    apiRequest<NotificationItem[]>('notifications')
                      .then(setHistory)
                      .catch(() => {})
                  }
                }}
                className={`relative flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active ? 'text-white' : 'text-slate-300 hover:bg-white/[0.04]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600/90 to-indigo-600/90"
                  />
                )}
                <Icon size={16} className="relative z-10 shrink-0" />
                <span className="relative z-10">{label}</span>
              </button>
            )
          })}
        </nav>

        {/* Right Detail Panel */}
        <section className="glass-card p-5 sm:p-7 space-y-6">
          {section === 'profile' && (
            <form onSubmit={saveProfile} className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-white">Your Profile</h2>
                <p className="text-xs text-slate-400">
                  Manage your display name and local scheduling timezone.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-blue-600 to-violet-600 text-2xl font-bold text-white shadow-[0_0_30px_rgba(47,107,255,0.5)] ring-4 ring-indigo-300/20">
                  {initials}
                </div>
                <div className="flex-1 space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="set-name" className="block text-xs font-medium text-slate-300">
                      Name
                    </label>
                    <input
                      id="set-name"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      required
                      maxLength={80}
                      className="cosmic-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="set-tz" className="block text-xs font-medium text-slate-300">
                      Timezone
                    </label>
                    <select
                      id="set-tz"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="cosmic-select"
                    >
                      {COMMON_TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-white/10 pt-4">
                <button type="submit" className="btn-cosmic">
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {section === 'notifications' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">Notifications</h2>
                  <p className="text-xs text-slate-400">
                    Enable browser or native device alerts for your reminders.
                  </p>
                </div>
                <button type="button" onClick={() => void enablePush()} className="btn-cosmic">
                  Turn On Notifications
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-white">Recent Delivery History</h3>
                {!history ? (
                  <p className="text-xs text-slate-400">Loading history…</p>
                ) : history.length === 0 ? (
                  <p className="text-xs text-slate-400">No notifications sent yet.</p>
                ) : (
                  <ul className="space-y-2 max-h-64 overflow-y-auto cosmic-scroll">
                    {history.map((h) => (
                      <li
                        key={h.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs"
                      >
                        <span className="text-slate-100">{h.text}</span>
                        <span className={h.ok ? 'text-emerald-300' : 'text-rose-300'}>
                          {h.ok ? 'Sent' : 'Failed'} • {new Date(h.at * 1000).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {section === 'security' && (
            <div className="space-y-6">
              <form onSubmit={changePassword} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Change Password</h2>
                  <p className="text-xs text-slate-400">
                    Updating your password signs out all other active devices.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="sec-cur" className="block text-xs font-medium text-slate-300">
                      Current Password
                    </label>
                    <input
                      id="sec-cur"
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                      className="cosmic-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="sec-new" className="block text-xs font-medium text-slate-300">
                      New Password (8+ chars)
                    </label>
                    <input
                      id="sec-new"
                      name="new_password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className="cosmic-input"
                    />
                  </div>
                </div>
                <button type="submit" className="btn-cosmic">
                  Update Password
                </button>
              </form>

              <div className="border-t border-white/10 pt-5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Sign Out</h3>
                  <p className="text-xs text-slate-400">End your current session on this browser.</p>
                </div>
                <button type="button" onClick={onLogout} className="btn-ghost text-rose-200">
                  <LogOutIcon size={15} />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}

          {section === 'danger' && (
            <form onSubmit={deleteAccount} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-rose-300">Delete Account</h2>
                <p className="text-sm text-slate-300 mt-1">
                  This permanently deletes your account, tasks, schedules, reminders, projects, and memories. This action cannot be undone.
                </p>
              </div>
              <div className="space-y-1 max-w-sm">
                <label htmlFor="del-pw" className="block text-xs font-medium text-slate-300">
                  Confirm Your Password
                </label>
                <input
                  id="del-pw"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="cosmic-input"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
              >
                <TrashIcon size={15} />
                <span>Delete My Account Permanently</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
