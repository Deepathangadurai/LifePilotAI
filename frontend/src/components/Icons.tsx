import type { SVGProps } from 'react'
import type { NavId } from '../api'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

const base = (size = 18, props: IconProps) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
  ...props,
})

export function DashboardIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
    </svg>
  )
}

export function AssistantIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="4" y="6" width="16" height="12" rx="5" />
      <path d="M12 2v4" />
      <circle cx="9.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <path d="M8 21h8" />
    </svg>
  )
}

export function PlannerIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m8 10 1.5 1.5L12.5 8.5" />
      <path d="M15 10h2" />
      <path d="M8 15h9" />
    </svg>
  )
}

export function CalendarIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
      <circle cx="9" cy="14.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function RemindersIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M6.5 9.5a5.5 5.5 0 1 1 11 0c0 4.5 1.8 6 1.8 6H4.7s1.8-1.5 1.8-6Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  )
}

export function CareerIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="m3 9 9-4 9 4-9 4-9-4Z" />
      <path d="M7 11.2V16c0 1.5 2.2 2.8 5 2.8s5-1.3 5-2.8v-4.8" />
      <path d="M21 10v5" />
    </svg>
  )
}

export function ProjectsIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M3 7a2 2 0 0 1 2-2h4.2l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M8 13h8" />
    </svg>
  )
}

export function YoutubeIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
      <path d="m10 9.2 5 2.8-5 2.8V9.2Z" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function EarningIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function BloggingIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

export function MemoryIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M9.5 4.5a3 3 0 0 0-5 2.2A3 3 0 0 0 4 12a3 3 0 0 0 2 5.2A3 3 0 0 0 11.5 19V5a2 2 0 0 0-2-.5Z" />
      <path d="M14.5 4.5a3 3 0 0 1 5 2.2A3 3 0 0 1 20 12a3 3 0 0 1-2 5.2A3 3 0 0 1 12.5 19V5a2 2 0 0 1 2-.5Z" />
    </svg>
  )
}

export function ReviewIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M5 4h11l3 3v13H5V4Z" />
      <path d="m9 12 2 2 4-4" />
      <path d="M9 16.5h6" />
    </svg>
  )
}

export function SettingsIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  )
}

export function SearchIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

export function SparklesIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 3 13.8 8.2 19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
      <path d="M19 3v3M20.5 4.5h-3M5 18v3M6.5 19.5h-3" />
    </svg>
  )
}

export function PlusIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CheckIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

export function TrashIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M4 6h16M9 6V4h6v2M7 6l1 14h8l1-14" />
    </svg>
  )
}

export function EditIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

export function MicIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
    </svg>
  )
}

export function SendIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="m21 3-9.5 18-2.5-7.5L1.5 11 21 3Z" />
      <path d="m21 3-12 10.5" />
    </svg>
  )
}

export function ChevronLeftIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

export function ChevronRightIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

export function ArrowRightIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export function MenuIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function CloseIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export function ClockIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

export function LogOutIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </svg>
  )
}

export function UploadIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  )
}

export function ShieldIcon({ size, ...p }: IconProps) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.2 8 9.5 4.6-1.3 8-4.7 8-9.5V6.5L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

export function NavIcon({ id, size = 18 }: { id: NavId; size?: number }) {
  switch (id) {
    case 'dashboard': return <DashboardIcon size={size} />
    case 'assistant': return <AssistantIcon size={size} />
    case 'planner': return <PlannerIcon size={size} />
    case 'calendar': return <CalendarIcon size={size} />
    case 'reminders': return <RemindersIcon size={size} />
    case 'career': return <CareerIcon size={size} />
    case 'projects': return <ProjectsIcon size={size} />
    case 'youtube': return <YoutubeIcon size={size} />
    case 'earning': return <EarningIcon size={size} />
    case 'blogging': return <BloggingIcon size={size} />
    case 'memory': return <MemoryIcon size={size} />
    case 'review': return <ReviewIcon size={size} />
    case 'settings': return <SettingsIcon size={size} />
  }
}
