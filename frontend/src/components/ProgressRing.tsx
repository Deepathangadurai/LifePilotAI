import { useEffect, useId, useRef, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { CloseIcon } from './Icons'

export function ProgressRing({
  percent,
  size = 96,
  stroke = 8,
  label,
  sublabel,
  accent = 'cyan',
}: {
  percent: number
  size?: number
  stroke?: number
  label?: string
  sublabel?: string
  accent?: 'cyan' | 'violet' | 'emerald'
}) {
  const uid = useId().replace(/:/g, '')
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (clamped / 100) * c

  const stops =
    accent === 'emerald'
      ? ['#34d399', '#06b6d4']
      : accent === 'violet'
        ? ['#38bdf8', '#8b5cf6', '#d946ef']
        : ['#35d6f5', '#2f6bff', '#8b5cf6']

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ? `${label}: ` : ''}${clamped}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="55%" stopColor={stops[1]} />
            {stops[2] && <stop offset="100%" stopColor={stops[2]} />}
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(120, 145, 220, 0.16)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-grad-${uid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${stops[0]}66)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="tabular-nums text-base sm:text-lg font-bold text-white">{clamped}%</span>
        {sublabel && <span className="text-[10px] text-slate-400">{sublabel}</span>}
      </div>
    </div>
  )
}

export function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority || 'normal').toLowerCase()
  const style =
    p === 'high'
      ? 'bg-rose-500/18 text-rose-300 border-rose-400/35'
      : p === 'medium' || p === 'normal'
        ? 'bg-amber-500/16 text-amber-300 border-amber-400/30'
        : 'bg-emerald-500/16 text-emerald-300 border-emerald-400/30'

  const label = p.charAt(0).toUpperCase() + p.slice(1)

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          p === 'high' ? 'bg-rose-400' : p === 'medium' || p === 'normal' ? 'bg-amber-400' : 'bg-emerald-400'
        }`}
      />
      {label}
    </span>
  )
}

export function MiniActivityBars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values)
  return (
    <div className="flex items-end gap-1.5 h-10" aria-hidden="true">
      {values.map((v, idx) => {
        const pct = Math.max(18, Math.round((v / max) * 100))
        return (
          <motion.span
            key={idx}
            initial={{ scaleY: 0.15, opacity: 0.4 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: idx * 0.04 }}
            style={{ height: `${pct}%`, transformOrigin: 'bottom' }}
            className="w-2 rounded-t-full bg-gradient-to-t from-blue-600 via-cyan-400 to-violet-400 shadow-[0_0_10px_rgba(53,214,245,0.45)]"
          />
        )
      })}
    </div>
  )
}

export function ModalDialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const headingId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={headingId}
      className="cosmic-dialog"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      {open && (
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-indigo-400/15 pb-3">
            <h2 id={headingId} className="text-lg font-semibold text-white">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon size={18} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
