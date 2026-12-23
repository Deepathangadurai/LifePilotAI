import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  NAV_ITEMS,
  formatDueRelative,
  type BlockItem,
  type MemoryItem,
  type NavId,
  type OrbStatus,
  type ProjectItem,
  type RecordItem,
  type ReminderItem,
  type TaskItem,
} from '../api'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  LogOutIcon,
  MenuIcon,
  NavIcon,
  RemindersIcon,
  SearchIcon,
  SparklesIcon,
} from './Icons'
import LifePilotOrb from './LifePilotOrb'

type SearchResult = {
  id: string
  title: string
  subtitle: string
  nav: NavId
}

type AppShellProps = {
  active: NavId
  onNavigate: (id: NavId) => void
  userName: string
  orbStatus: OrbStatus
  online: boolean
  error: string
  onClearError: () => void
  onLogout: () => void
  tasks: TaskItem[]
  blocks: BlockItem[]
  reminders: ReminderItem[]
  projects: ProjectItem[]
  records: RecordItem[]
  memories: MemoryItem[]
  onSnoozeReminder: (id: number) => void
  children: ReactNode
}

const MOBILE_DOCK_IDS: NavId[] = ['dashboard', 'assistant', 'planner', 'projects']

export default function AppShell({
  active,
  onNavigate,
  userName,
  orbStatus,
  online,
  error,
  onClearError,
  onLogout,
  tasks,
  blocks,
  reminders,
  projects,
  records,
  memories,
  onSnoozeReminder,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const bellRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const drawerRef = useRef<HTMLDialogElement>(null)

  const currentMeta = NAV_ITEMS.find((n) => n.id === active) ?? NAV_ITEMS[0]
  const initials = (userName.trim().slice(0, 2) || 'LP').toUpperCase()

  const dueCount = useMemo(
    () => reminders.filter((r) => r.due * 1000 <= Date.now() + 86400000).length,
    [reminders]
  )

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: SearchResult[] = []
    for (const t of tasks) {
      if (t.title.toLowerCase().includes(q)) {
        out.push({
          id: `task-${t.id}`,
          title: t.title,
          subtitle: t.done ? 'Task • Completed' : 'Task • Pending',
          nav: 'dashboard',
        })
      }
    }
    for (const b of blocks) {
      if (b.title.toLowerCase().includes(q)) {
        out.push({
          id: `block-${b.id}`,
          title: b.title,
          subtitle: `Planner • ${b.start}–${b.end}`,
          nav: 'planner',
        })
      }
    }
    for (const r of reminders) {
      if (r.text.toLowerCase().includes(q)) {
        out.push({
          id: `rem-${r.id}`,
          title: r.text,
          subtitle: `Reminder • ${formatDueRelative(r.due)}`,
          nav: 'reminders',
        })
      }
    }
    for (const p of projects) {
      if (p.name.toLowerCase().includes(q) || p.notes.toLowerCase().includes(q)) {
        const nav: NavId =
          p.area === 'career'
            ? 'career'
            : p.area === 'content'
              ? 'youtube'
              : p.area === 'earning'
                ? 'earning'
                : p.area === 'blog'
                  ? 'blogging'
                  : 'projects'
        out.push({
          id: `proj-${p.id}`,
          title: p.name,
          subtitle: `Goal / Project • ${p.steps.filter((s) => s.done).length}/${p.steps.length} steps`,
          nav,
        })
      }
    }
    for (const rec of records) {
      if (rec.title.toLowerCase().includes(q) || rec.status.toLowerCase().includes(q)) {
        const nav: NavId =
          rec.kind === 'job' ? 'career' : rec.kind === 'content' ? 'youtube' : 'earning'
        out.push({
          id: `rec-${rec.id}`,
          title: rec.title,
          subtitle: `Tracker • ${rec.status || rec.kind}`,
          nav,
        })
      }
    }
    for (const m of memories) {
      if (m.text.toLowerCase().includes(q)) {
        out.push({
          id: `mem-${m.id}`,
          title: m.text,
          subtitle: 'AI Memory',
          nav: 'memory',
        })
      }
    }
    return out.slice(0, 8)
  }, [query, tasks, blocks, reminders, projects, records, memories])

  useEffect(() => {
    const dialog = drawerRef.current
    if (!dialog) return
    if (mobileMenuOpen && !dialog.open) dialog.showModal()
    else if (!mobileMenuOpen && dialog.open) dialog.close()
  }, [mobileMenuOpen])

  useEffect(() => {
    function handlePointer(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false)
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false)
    }
    document.addEventListener('mousedown', handlePointer)
    return () => document.removeEventListener('mousedown', handlePointer)
  }, [])

  function pickNav(id: NavId) {
    onNavigate(id)
    setMobileMenuOpen(false)
    setBellOpen(false)
    setSearchFocused(false)
  }

  const renderNavGroups = (compact: boolean, scope: string) => {
    const groups: { key: 'core' | 'growth' | 'system'; label: string }[] = [
      { key: 'core', label: 'Workspace' },
      { key: 'growth', label: 'Modules' },
      { key: 'system', label: 'Personal' },
    ]
    return (
      <div className="space-y-3">
        {groups.map((g, gi) => (
          <div key={g.key} className="space-y-1">
            {!compact && (
              <p className="px-3 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400/75">
                {g.label}
              </p>
            )}
            {compact && gi > 0 && <div className="mx-3 my-1.5 border-t border-indigo-400/15" />}
            <ul className="space-y-0.5" role="list">
              {NAV_ITEMS.filter((item) => item.group === g.key).map((item) => {
                const isActive = active === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => pickNav(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      title={compact ? item.label : undefined}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors min-h-11 ${
                        compact ? 'justify-center px-2' : ''
                      } ${isActive ? 'text-white' : 'text-slate-300/80 hover:text-white hover:bg-white/[0.04]'}`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={`nav-pill-${scope}`}
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600/95 via-indigo-600/95 to-violet-600/90 shadow-[0_6px_22px_-4px_rgba(47,107,255,0.72),inset_0_1px_0_rgba(255,255,255,0.25)]"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`relative z-10 shrink-0 transition-transform duration-200 ${
                          isActive ? 'text-cyan-200 scale-105' : 'text-slate-400 group-hover:text-cyan-300'
                        }`}
                      >
                        <NavIcon id={item.id} size={18} />
                      </span>
                      {!compact && (
                        <span className="relative z-10 truncate">{item.label}</span>
                      )}
                      {!compact && item.id === 'reminders' && dueCount > 0 && (
                        <span className="relative z-10 ml-auto rounded-full bg-cyan-400/20 border border-cyan-400/35 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-cyan-200">
                          {dueCount}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip">
      {/* Ambient Cosmic Aura Layers */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="animate-aurora-a absolute -top-36 -left-32 h-[34rem] w-[34rem] rounded-full opacity-35 blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(47,107,255,0.55) 0%, rgba(124,77,255,0.32) 48%, transparent 75%)',
          }}
        />
        <div
          className="animate-aurora-b absolute -bottom-40 -right-28 h-[36rem] w-[36rem] rounded-full opacity-30 blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(217,70,239,0.42) 0%, rgba(53,214,245,0.34) 45%, transparent 76%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(180,210,255,0.8) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* Desktop + Tablet Persistent Sidebar */}
      <aside
        className={`relative z-20 hidden md:flex flex-col shrink-0 border-r border-indigo-400/15 bg-[#070c20]/90 backdrop-blur-xl transition-[width] duration-300 ease-out sticky top-0 h-dvh ${
          sidebarCollapsed ? 'md:w-[78px]' : 'md:w-[78px] lg:w-[252px]'
        }`}
      >
        {/* Brand Bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-4 border-b border-indigo-400/12">
          <button
            type="button"
            onClick={() => pickNav('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <LifePilotOrb size="xs" status={orbStatus} showRings={false} />
            <div className={`${sidebarCollapsed ? 'hidden' : 'hidden lg:block'} min-w-0`}>
              <span className="block truncate font-bold tracking-tight text-base text-white">
                LifePilot <span className="text-cyan-300">AI</span>
              </span>
              <span className="block text-[10px] font-medium text-slate-400">Personal OS</span>
            </div>
          </button>

          {/* Collapse toggle (Desktop lg+) */}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
          >
            {sidebarCollapsed ? <ChevronRightIcon size={16} /> : <ChevronLeftIcon size={16} />}
          </button>

          {/* Tablet drawer expand button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open full navigation menu"
            className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <MenuIcon size={16} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary" className="cosmic-scroll flex-1 overflow-y-auto px-2.5 py-3">
          <div className={sidebarCollapsed ? 'block' : 'block lg:hidden'}>
            {renderNavGroups(true, 'rail')}
          </div>
          {!sidebarCollapsed && (
            <div className="hidden lg:block">{renderNavGroups(false, 'full')}</div>
          )}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="border-t border-indigo-400/12 p-3">
          <div
            className={`flex items-center gap-2.5 rounded-xl bg-white/[0.035] border border-indigo-400/12 p-2 ${
              sidebarCollapsed ? 'justify-center' : 'justify-center lg:justify-between'
            }`}
          >
            <button
              type="button"
              onClick={() => pickNav('settings')}
              className="flex items-center gap-2.5 min-w-0 text-left"
              title="Account settings"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-blue-600 to-violet-600 text-xs font-bold text-white shadow-[0_0_16px_rgba(53,214,245,0.45)]">
                {initials}
              </span>
              {!sidebarCollapsed && (
                <div className="hidden lg:block min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{userName}</p>
                  <p className="truncate text-[11px] text-cyan-300/80">Personal Workspace</p>
                </div>
              )}
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                title="Log out"
                className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOutIcon size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Command Header */}
        <header className="safe-top-header sticky top-0 z-30 border-b border-indigo-400/12 bg-[#060a1c]/82 px-3.5 sm:px-6 py-3 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
            {/* Mobile Menu + Brand/Title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-indigo-400/15 text-slate-200 hover:bg-white/10"
              >
                <MenuIcon size={18} />
              </button>
              <div className="flex items-center gap-2 md:hidden min-w-0">
                <LifePilotOrb size="xs" status={orbStatus} showRings={false} onClick={() => pickNav('assistant')} />
                <span className="truncate font-bold text-base text-white">{currentMeta.label}</span>
              </div>
              <div className="hidden md:flex items-center gap-2 text-sm text-slate-300">
                <span className="text-cyan-300">
                  <NavIcon id={active} size={17} />
                </span>
                <span className="font-semibold text-white">{currentMeta.label}</span>
              </div>
            </div>

            {/* Global Search Bar (Desktop & Tablet inline, Mobile toggle) */}
            <div
              ref={searchRef}
              className={`${
                mobileSearchOpen
                  ? 'absolute inset-x-3 top-2.5 z-40 flex'
                  : 'hidden sm:flex flex-1 max-w-md mx-auto'
              } relative`}
            >
              <div className="relative flex w-full items-center">
                <span className="pointer-events-none absolute left-3.5 text-slate-400">
                  <SearchIcon size={16} />
                </span>
                <input
                  type="search"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setSearchFocused(true)
                  }}
                  placeholder="Search tasks, plans, projects, memories..."
                  aria-label="Search workspace"
                  className="cosmic-input !pl-10 !pr-9 !py-2 text-sm !bg-[#0d1433]/95"
                />
                {(query || mobileSearchOpen) && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('')
                      setMobileSearchOpen(false)
                      setSearchFocused(false)
                    }}
                    className="absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-white"
                  >
                    <CloseIcon size={14} />
                  </button>
                )}
              </div>

              <AnimatePresence>
                {searchFocused && query.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="glass-panel absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 rounded-2xl p-2 shadow-2xl"
                  >
                    {searchResults.length > 0 ? (
                      <ul className="space-y-1 max-h-72 overflow-y-auto cosmic-scroll">
                        {searchResults.map((res) => (
                          <li key={res.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setQuery('')
                                setMobileSearchOpen(false)
                                pickNav(res.nav)
                              }}
                              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-blue-500/15"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-white">{res.title}</p>
                                <p className="truncate text-xs text-slate-400">{res.subtitle}</p>
                              </div>
                              <span className="shrink-0 text-xs text-cyan-300">Open</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-3 py-4 text-center text-sm text-slate-400">
                        No matches for “{query}”
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Quick Action Cluster */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="Search"
                className="inline-flex sm:hidden h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-indigo-400/15 text-slate-200"
              >
                <SearchIcon size={17} />
              </button>

              {/* Quick AI Assistant Shortcut */}
              <button
                type="button"
                onClick={() => pickNav('assistant')}
                aria-label="Open AI Assistant"
                title="AI Assistant"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500/15 to-violet-500/20 border border-cyan-400/25 px-3 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50 transition-colors"
              >
                <SparklesIcon size={15} />
                <span>Ask AI</span>
              </button>

              {/* Notification Bell Popover */}
              <div ref={bellRef} className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((o) => !o)}
                  aria-expanded={bellOpen}
                  aria-label={`Reminders and alerts${dueCount ? `, ${dueCount} upcoming` : ''}`}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-indigo-400/15 text-slate-200 hover:bg-white/10"
                >
                  <RemindersIcon size={18} />
                  {dueCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 px-1 text-[10px] font-bold tabular-nums text-slate-950 shadow-[0_0_10px_rgba(53,214,245,0.8)]">
                      {dueCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {bellOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="glass-panel absolute right-0 top-[calc(100%+0.55rem)] z-50 w-80 max-w-[90dvw] rounded-2xl p-4 shadow-2xl space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">Upcoming Alerts</h3>
                        <button
                          type="button"
                          onClick={() => pickNav('reminders')}
                          className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
                        >
                          Manage all
                        </button>
                      </div>
                      {reminders.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">No reminders scheduled yet.</p>
                      ) : (
                        <ul className="space-y-2 max-h-64 overflow-y-auto cosmic-scroll">
                          {reminders.slice(0, 5).map((r) => (
                            <li
                              key={r.id}
                              className="flex items-start justify-between gap-2 rounded-xl bg-white/[0.04] border border-white/10 p-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-white">{r.text}</p>
                                <p
                                  className={`text-[11px] ${
                                    r.due * 1000 <= Date.now() ? 'text-amber-300' : 'text-slate-400'
                                  }`}
                                >
                                  {formatDueRelative(r.due)}
                                </p>
                              </div>
                              {r.repeat === 'none' && (
                                <button
                                  type="button"
                                  onClick={() => onSnoozeReminder(r.id)}
                                  className="shrink-0 rounded-lg bg-cyan-500/15 px-2 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                                >
                                  +10m
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Avatar Shortcut */}
              <button
                type="button"
                onClick={() => pickNav('settings')}
                aria-label="Open profile settings"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-blue-600 to-violet-600 text-xs font-bold text-white shadow-[0_0_16px_rgba(47,107,255,0.45)] ring-2 ring-indigo-300/25 hover:ring-cyan-300/60 transition-all"
              >
                {initials}
              </button>
            </div>
          </div>
        </header>

        {/* System Status Alerts */}
        <div className="mx-auto w-full max-w-[1440px] px-3.5 sm:px-6">
          {!online && (
            <div
              role="status"
              className="mt-3 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2.5 text-sm text-amber-200"
            >
              You are currently offline. Changes cannot be saved until your connection returns.
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={onClearError}
                aria-label="Dismiss error"
                className="rounded-lg p-1 text-rose-200 hover:bg-rose-500/20"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          )}
        </div>

        {/* Main Fluid Content Canvas */}
        <main
          id="main-content"
          tabIndex={-1}
          className="shell-main mx-auto w-full max-w-[1440px] flex-1 px-3.5 sm:px-6 pt-4 sm:pt-6 pb-28 md:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile Floating Bottom Navigation Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="safe-bottom-dock fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-indigo-400/20 bg-[#080e24]/92 backdrop-blur-xl shadow-[0_-10px_40px_rgba(2,6,23,0.85)]"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 gap-1 pt-1.5" role="list">
          {MOBILE_DOCK_IDS.map((id) => {
            const meta = NAV_ITEMS.find((n) => n.id === id)!
            const isActive = active === id
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => pickNav(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex w-full flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium min-h-11 ${
                    isActive ? 'text-white' : 'text-slate-400'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-dock-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-blue-500/35 to-violet-600/30 border border-cyan-400/35"
                      aria-hidden="true"
                    />
                  )}
                  <span className={`relative z-10 ${isActive ? 'text-cyan-300' : ''}`}>
                    <NavIcon id={id} size={18} />
                  </span>
                  <span className="relative z-10 truncate">{meta.shortLabel}</span>
                </button>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="All modules menu"
              className={`relative flex w-full flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium min-h-11 ${
                !MOBILE_DOCK_IDS.includes(active) ? 'text-cyan-300' : 'text-slate-400'
              }`}
            >
              <MenuIcon size={18} />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobile & Tablet Accessible Slide-over Drawer via Native Modal <dialog> */}
      <dialog
        ref={drawerRef}
        aria-label="All navigation modules"
        className="cosmic-dialog !max-w-sm"
        onCancel={(e) => {
          e.preventDefault()
          setMobileMenuOpen(false)
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setMobileMenuOpen(false)
        }}
      >
        <div className="flex max-h-[85dvh] flex-col p-4">
          <div className="flex items-center justify-between border-b border-indigo-400/15 pb-3 mb-3">
            <div className="flex items-center gap-2.5">
              <LifePilotOrb size="xs" status={orbStatus} showRings={false} />
              <div>
                <p className="font-bold text-white text-sm">LifePilot AI</p>
                <p className="text-[11px] text-slate-400">{userName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-slate-300"
            >
              <CloseIcon size={18} />
            </button>
          </div>
          <div className="cosmic-scroll flex-1 overflow-y-auto pr-1">
            {renderNavGroups(false, 'drawer')}
          </div>
          <div className="mt-3 border-t border-indigo-400/15 pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                onLogout()
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/12 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20"
            >
              <LogOutIcon size={16} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
