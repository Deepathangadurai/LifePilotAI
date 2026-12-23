import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { apiRequest, type OrbStatus } from '../api'
import { ArrowRightIcon, ShieldIcon, SparklesIcon } from '../components/Icons'
import LifePilotOrb from '../components/LifePilotOrb'

type AuthViewProps = {
  onSuccess: (name: string) => void
  onBusyChange: (busy: boolean) => void
}

export default function AuthView({ onSuccess, onBusyChange }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login')
  const [resetToken, setResetToken] = useState(() =>
    location.hash.startsWith('#reset=') ? location.hash.slice(7) : ''
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const orbStatus: OrbStatus = error ? 'error' : busy ? 'thinking' : 'idle'

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setBusy(true)
    onBusyChange(true)
    setError('')
    setNotice('')
    try {
      if (resetToken) {
        await apiRequest('reset', 'POST', { ...body, token: resetToken })
        history.replaceState(null, '', '/')
        setResetToken('')
        setMode('login')
        setNotice('Password updated. You can now log in.')
        form.reset()
      } else if (mode === 'forgot') {
        await apiRequest('forgot', 'POST', body)
        setNotice('If that email has an account, a reset link is on its way.')
        form.reset()
      } else {
        const res = await apiRequest<{ name: string }>(
          mode === 'signup' ? 'register' : 'login',
          'POST',
          body
        )
        form.reset()
        onSuccess(res.name)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Check your details and try again. Passwords need at least 8 characters.'
      )
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-x-clip bg-[var(--bg-canvas)] px-4 py-10">
      {/* Ambient Cosmic Background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="animate-aurora-a absolute -top-32 left-1/4 h-[32rem] w-[32rem] rounded-full opacity-35 blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(53,214,245,0.45) 0%, rgba(47,107,255,0.45) 45%, transparent 74%)',
          }}
        />
        <div
          className="animate-aurora-b absolute -bottom-32 right-1/4 h-[32rem] w-[32rem] rounded-full opacity-30 blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(217,70,239,0.42) 0%, rgba(124,77,255,0.38) 50%, transparent 76%)',
          }}
        />
      </div>

      <motion.main
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-card relative z-10 w-full max-w-md p-6 sm:p-8 space-y-6"
      >
        {/* Mascot Hero */}
        <div className="flex flex-col items-center text-center space-y-2">
          <LifePilotOrb size="md" status={orbStatus} />
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
            <SparklesIcon size={13} />
            <span>Personal AI Copilot</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            LifePilot <span className="text-cyan-300">AI</span>
          </h1>
          <p className="text-sm text-slate-300">
            {resetToken
              ? 'Choose a strong new password for your workspace.'
              : mode === 'forgot'
                ? 'Enter your email and we will send a password reset link.'
                : 'Your day, goals, career, and AI plans in one cosmic workspace.'}
          </p>
        </div>

        {/* Mode Switcher */}
        {!resetToken && mode !== 'forgot' && (
          <div className="grid grid-cols-2 rounded-2xl bg-[#070b1e] p-1 border border-indigo-400/15">
            {(['login', 'signup'] as const).map((m) => {
              const active = mode === m
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m)
                    setError('')
                    setNotice('')
                  }}
                  className={`relative rounded-xl py-2 text-sm font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 shadow-[0_6px_18px_-4px_rgba(47,107,255,0.65)]"
                    />
                  )}
                  <span className="relative z-10">
                    {m === 'login' ? 'Sign In' : 'Create Account'}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-sm text-emerald-200"
          >
            {notice}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {resetToken ? (
            <div className="space-y-1.5">
              <label htmlFor="reset-password" className="block text-xs font-medium text-slate-300">
                New Password (8+ characters)
              </label>
              <input
                id="reset-password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Enter your new password"
                className="cosmic-input"
              />
            </div>
          ) : mode === 'forgot' ? (
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-300">
                Account Email
              </label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="alex@example.com"
                className="cosmic-input"
              />
            </div>
          ) : (
            <>
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
                    Your Name
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    required
                    maxLength={80}
                    autoComplete="name"
                    placeholder="Alex Explorer"
                    className="cosmic-input"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="alex@example.com"
                  className="cosmic-input"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  placeholder="8+ characters"
                  className="cosmic-input"
                />
              </div>
            </>
          )}

          <button type="submit" disabled={busy} className="btn-cosmic w-full">
            <span>
              {busy
                ? 'Connecting…'
                : resetToken
                  ? 'Update Password'
                  : mode === 'forgot'
                    ? 'Send Reset Link'
                    : mode === 'signup'
                      ? 'Launch Workspace'
                      : 'Sign In to LifePilot'}
            </span>
            <ArrowRightIcon size={16} />
          </button>
        </form>

        <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldIcon size={13} className="text-cyan-300" />
            Private encrypted session
          </span>
          {!resetToken && (
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'forgot' ? 'login' : 'forgot')
                setError('')
                setNotice('')
              }}
              className="text-cyan-300 hover:text-cyan-200 font-medium min-h-8"
            >
              {mode === 'forgot' ? 'Back to Sign In' : 'Forgot password?'}
            </button>
          )}
        </div>
      </motion.main>
    </div>
  )
}
