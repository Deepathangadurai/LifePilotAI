import { useId } from 'react'
import { motion } from 'motion/react'
import type { OrbStatus } from '../api'

type LifePilotOrbProps = {
  status?: OrbStatus
  size?: 'xs' | 'sm' | 'md' | 'lg'
  onClick?: () => void
  className?: string
  showRings?: boolean
}

const sizeMap = {
  xs: { box: 'w-10 h-10', svg: 40 },
  sm: { box: 'w-24 h-24', svg: 96 },
  md: { box: 'w-44 h-44 sm:w-48 sm:h-48', svg: 192 },
  lg: { box: 'w-52 h-52 sm:w-60 sm:h-60', svg: 240 },
}

export default function LifePilotOrb({
  status = 'idle',
  size = 'md',
  onClick,
  className = '',
  showRings = true,
}: LifePilotOrbProps) {
  const uid = useId().replace(/:/g, '')
  const dims = sizeMap[size]

  const palette =
    status === 'error'
      ? { primary: '#fb7185', secondary: '#f43f5e', glow: 'rgba(251,113,133,0.5)', eye: '#ffe4e6' }
      : status === 'listening'
        ? { primary: '#22d3ee', secondary: '#38bdf8', glow: 'rgba(34,211,238,0.65)', eye: '#cffafe' }
        : status === 'thinking'
          ? { primary: '#a855f7', secondary: '#35d6f5', glow: 'rgba(168,85,247,0.58)', eye: '#e0f2fe' }
          : { primary: '#35d6f5', secondary: '#6366f1', glow: 'rgba(47,107,255,0.55)', eye: '#9ef5ff' }

  return (
    <motion.div
      className={`orb relative inline-flex items-center justify-center select-none ${dims.box} ${
        status === 'thinking' ? 'thinking' : status === 'listening' ? 'listening' : status === 'error' ? 'error' : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
      whileHover={onClick ? { scale: 1.05 } : undefined}
      whileTap={onClick ? { scale: 0.96 } : undefined}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      onClick={onClick}
      role={onClick ? 'button' : 'img'}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      aria-label={
        onClick
          ? `Open AI Assistant (LifePilot status: ${status})`
          : `LifePilot AI companion status: ${status}`
      }
    >
      {/* Volumetric background plasma halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl opacity-75 transition-colors duration-500"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${palette.primary}66 0%, ${palette.secondary}44 45%, rgba(217,70,239,0.22) 72%, transparent 82%)`,
        }}
      />

      {/* Listening / thinking outer pulse ring */}
      {(status === 'listening' || status === 'thinking') && showRings && (
        <span
          aria-hidden="true"
          className="animate-pulse-ring pointer-events-none absolute inset-2 rounded-full border-2"
          style={{ borderColor: palette.primary }}
        />
      )}

      {/* Concentric neon orbital energy rings beneath the bot */}
      {showRings && size !== 'xs' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id={`ringA-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.primary} stopOpacity="0.9" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#d946ef" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id={`ringB-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#35d6f5" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#7c4dff" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Tilted bottom cosmic rings */}
          <g transform="translate(110 166) scale(1 0.34)">
            <circle
              r="96"
              fill="none"
              stroke={`url(#ringA-${uid})`}
              strokeWidth="2.2"
              strokeDasharray="160 36 48 24"
              className={status === 'thinking' ? 'animate-orb-spin-fast' : 'animate-orb-spin'}
            />
            <circle
              r="76"
              fill="none"
              stroke={`url(#ringB-${uid})`}
              strokeWidth="1.8"
              strokeDasharray="90 28 30 18"
              className="animate-orb-spin-rev"
            />
            <circle
              r="54"
              fill="none"
              stroke={palette.primary}
              strokeOpacity="0.45"
              strokeWidth="1.4"
            />
          </g>

          {/* Subtle circular halo around the head */}
          <circle
            cx="110"
            cy="96"
            r="74"
            fill="none"
            stroke={`url(#ringB-${uid})`}
            strokeWidth="1.4"
            strokeDasharray="24 14 78 22"
            opacity="0.7"
            className={status === 'thinking' ? 'animate-orb-spin-fast' : 'animate-orb-spin'}
            style={{ transformOrigin: '110px 96px' }}
          />

          {/* Orbiting sparkle motes */}
          <circle cx="40" cy="74" r="2.2" fill="#9ef5ff" opacity="0.85" />
          <circle cx="182" cy="84" r="2.5" fill="#c084fc" opacity="0.85" />
          <circle cx="164" cy="46" r="1.6" fill="#35d6f5" opacity="0.75" />
          <circle cx="58" cy="144" r="1.8" fill="#e879f9" opacity="0.7" />
        </svg>
      )}

      {/* Floating Cosmic Companion Character */}
      <svg
        aria-hidden="true"
        viewBox="0 0 140 140"
        className={`relative z-10 h-[82%] w-[82%] drop-shadow-[0_12px_28px_rgba(37,99,235,0.55)] ${
          size !== 'xs' ? 'animate-orb-float' : ''
        }`}
      >
        <defs>
          <radialGradient id={`shell-${uid}`} cx="36%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#d8f8ff" />
            <stop offset="32%" stopColor="#5ec8ff" />
            <stop offset="72%" stopColor="#3558f5" />
            <stop offset="100%" stopColor="#1b1464" />
          </radialGradient>
          <linearGradient id={`visor-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#07102a" />
            <stop offset="100%" stopColor="#0e1b46" />
          </linearGradient>
          <radialGradient id={`core-${uid}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#72f2ff" />
            <stop offset="55%" stopColor="#2f6bff" />
            <stop offset="100%" stopColor="#5b21b6" />
          </radialGradient>
          <filter id={`glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle glowing body capsule */}
        <path
          d="M48 92c0-6 10-10 22-10s22 4 22 10v13c0 12-9.5 21-22 21s-22-9-22-21V92Z"
          fill={`url(#core-${uid})`}
          opacity="0.92"
        />
        <ellipse cx="70" cy="107" rx="11" ry="6" fill="#67e8f9" opacity="0.32" />

        {/* Ear pods */}
        <rect x="20" y="54" width="11" height="24" rx="5.5" fill="#4f46e5" stroke="#93c5fd" strokeWidth="1.3" />
        <rect x="109" y="54" width="11" height="24" rx="5.5" fill="#4f46e5" stroke="#93c5fd" strokeWidth="1.3" />

        {/* Antenna glow */}
        <path d="M70 28v-9" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="70" cy="16" r="4.5" fill={palette.primary} filter={`url(#glow-${uid})`} />

        {/* Main rounded head */}
        <rect
          x="28"
          y="28"
          width="84"
          height="68"
          rx="32"
          fill={`url(#shell-${uid})`}
          stroke="#bae6fd"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />

        {/* Glass reflection highlight */}
        <path
          d="M44 36c8-4 28-5 44 0"
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Dark cosmic visor */}
        <rect
          x="38"
          y="42"
          width="64"
          height="42"
          rx="20"
          fill={`url(#visor-${uid})`}
          stroke={palette.primary}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Expressive animated eyes */}
        {status === 'thinking' ? (
          <g filter={`url(#glow-${uid})`}>
            <circle cx="54" cy="63" r="4.5" fill={palette.eye}>
              <animate attributeName="opacity" values="0.35;1;0.35" dur="1s" repeatCount="indefinite" begin="0s" />
            </circle>
            <circle cx="70" cy="63" r="4.5" fill={palette.eye}>
              <animate attributeName="opacity" values="0.35;1;0.35" dur="1s" repeatCount="indefinite" begin="0.2s" />
            </circle>
            <circle cx="86" cy="63" r="4.5" fill={palette.eye}>
              <animate attributeName="opacity" values="0.35;1;0.35" dur="1s" repeatCount="indefinite" begin="0.4s" />
            </circle>
          </g>
        ) : status === 'listening' ? (
          <g filter={`url(#glow-${uid})`}>
            <rect x="49" y="55" width="5" height="16" rx="2.5" fill={palette.eye} className="animate-wave-bar" />
            <rect x="59" y="51" width="5" height="24" rx="2.5" fill={palette.eye} className="animate-wave-bar" style={{ animationDelay: '0.15s' }} />
            <rect x="69" y="53" width="5" height="20" rx="2.5" fill={palette.eye} className="animate-wave-bar" style={{ animationDelay: '0.3s' }} />
            <rect x="79" y="50" width="5" height="26" rx="2.5" fill={palette.eye} className="animate-wave-bar" style={{ animationDelay: '0.2s' }} />
            <rect x="89" y="56" width="5" height="14" rx="2.5" fill={palette.eye} className="animate-wave-bar" style={{ animationDelay: '0.1s' }} />
          </g>
        ) : (
          <g filter={`url(#glow-${uid})`} className="animate-eye-blink">
            <rect x="50" y="53" width="12" height="16" rx="6" fill={palette.eye} />
            <rect x="78" y="53" width="12" height="16" rx="6" fill={palette.eye} />
            <circle cx="54" cy="57" r="2.2" fill="#ffffff" />
            <circle cx="82" cy="57" r="2.2" fill="#ffffff" />
          </g>
        )}

        {/* Friendly smile arc */}
        {status !== 'listening' && (
          <path
            d={status === 'error' ? 'M63 77q7-4 14 0' : 'M63 74q7 5 14 0'}
            stroke={palette.primary}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.88"
          />
        )}
      </svg>
    </motion.div>
  )
}
