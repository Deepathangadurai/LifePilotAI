import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { apiRequest, type ChatMessage, type OrbStatus } from '../api'
import { CheckIcon, MicIcon, SendIcon, SparklesIcon } from '../components/Icons'
import LifePilotOrb from '../components/LifePilotOrb'
import { ModalDialog } from '../components/ProgressRing'

type AssistantViewProps = {
  userName: string
  pendingPrompt: string
  onConsumedPrompt: () => void
  onSyncAll: () => Promise<void>
}

const SUGGESTION_CHIPS = [
  { label: 'Plan my day', prompt: 'Plan my day. Ask about my energy and free time if you need to.' },
  { label: 'Show my progress', prompt: 'Summarise my progress this week from my stored schedule, tasks and projects. Say what data is missing.' },
  { label: 'What next?', prompt: 'What should I focus on now? Give at most three suggestions with a short reason each.' },
  { label: 'Give me study tips', prompt: 'Help with my career: find skill gaps, then suggest a learning plan, practice or interview preparation.' },
  { label: 'Content ideas', prompt: 'Research current topics in my niche and suggest video or post ideas with hooks and titles.' },
  { label: 'Blog help', prompt: 'Help me with a blog post: research topics and keywords, then outline it.' },
  { label: 'Earning ideas', prompt: 'Suggest realistic online earning options with skills, free tools, steps, challenges and scam warnings.' },
]

export default function AssistantView({
  userName,
  pendingPrompt,
  onConsumedPrompt,
  onSyncAll,
}: AssistantViewProps) {
  const [chat, setChat] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [checkinOpen, setCheckinOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  const orbStatus: OrbStatus = error
    ? 'error'
    : listening
      ? 'listening'
      : busy
        ? 'thinking'
        : 'idle'

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat, busy])

  useEffect(() => {
    if (pendingPrompt) {
      const promptToRun = pendingPrompt
      onConsumedPrompt()
      void send(promptToRun)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt])

  async function send(content: string) {
    const trimmed = content.trim()
    if (!trimmed || busy) return
    const next: ChatMessage[] = [...chat, { role: 'user', content: trimmed }]
    setChat(next)
    setText('')
    setBusy(true)
    setError('')
    setNote('')
    try {
      const r = await apiRequest<{ reply: string; actions?: number }>('chat', 'POST', {
        messages: next.slice(-11),
      })
      setChat([...next, { role: 'assistant', content: r.reply.slice(0, 4000) }])
      if (r.actions && r.actions > 0) {
        setNote(`LifePilot applied ${r.actions} update${r.actions > 1 ? 's' : ''} to your workspace.`)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Assistant could not reply right now.')
    } finally {
      setBusy(false)
      await onSyncAll()
    }
  }

  function startVoice() {
    const Speech =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition
    if (!Speech) {
      setError('Voice input is not supported in this browser.')
      return
    }
    const rec = new Speech()
    rec.onresult = (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) =>
      setText(e.results[0][0].transcript)
    rec.onerror = () => setError('Could not hear you. Please try again.')
    rec.onend = () => setListening(false)
    setError('')
    setListening(true)
    rec.start()
  }

  function submitCheckin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const prompt = `Daily check-in. Mood: ${d.get('mood') || 'not said'}. Energy: ${d.get('energy')}. Free hours today: ${d.get('hours')}. Plan the rest of my day realistically, with breaks, and save the schedule.`
    setCheckinOpen(false)
    void send(prompt)
  }

  return (
    <div className="assistant-workspace-grid">
      {/* Cosmic Companion Stage: Top compact header on mobile/tablet, Left stage on desktop */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-card assistant-stage relative overflow-hidden p-3.5 sm:p-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, #35d6f5, #6366f1 55%, transparent 78%)' }}
        />

        <div className="assistant-stage-main relative z-10">
          <LifePilotOrb
            size="lg"
            status={orbStatus}
            className="assistant-stage-orb"
          />
          <div className="space-y-1 min-w-0">
            <div className="assistant-stage-title-row">
              <h1 className="text-lg sm:text-xl font-bold text-white">LifePilot</h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  error
                    ? 'bg-rose-500/20 text-rose-300'
                    : listening
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : busy
                        ? 'bg-violet-500/20 text-violet-200'
                        : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {error ? 'Offline / Error' : listening ? 'Listening' : busy ? 'Thinking' : 'Online'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400">
              {listening
                ? 'Speak clearly — transcribing into your prompt…'
                : busy
                  ? 'Analyzing your schedule, projects, and tasks…'
                  : 'Always here to help you plan & achieve'}
            </p>
          </div>
        </div>

        {/* Audio Waveform Bar + Daily Check-in Trigger */}
        <div className="assistant-stage-footer relative z-10">
          <div className="assistant-stage-wave items-center justify-center gap-1 h-7" aria-hidden="true">
            {[0.35, 0.7, 0.45, 0.95, 0.6, 0.85, 0.4, 0.75, 0.5, 0.9, 0.45, 0.65].map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${Math.round(h * 24)}px`,
                  animationDelay: `${i * 0.08}s`,
                }}
                className={`w-1 rounded-full transition-colors ${
                  listening || busy
                    ? 'animate-wave-bar bg-gradient-to-t from-cyan-400 to-violet-400'
                    : 'bg-indigo-400/35'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setCheckinOpen(true)}
            className="btn-ghost w-full justify-center !px-3 !text-xs sm:!text-sm"
          >
            <SparklesIcon size={15} className="text-cyan-300 shrink-0" />
            <span className="hidden sm:inline">Daily Check-in</span>
            <span className="sm:hidden">Check-in</span>
          </button>
        </div>
      </motion.section>

      {/* Chat Workspace */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.06 }}
        className="glass-card flex flex-col justify-between p-3.5 sm:p-5 min-h-[22rem] sm:min-h-[28rem] lg:min-h-[36rem]"
      >
        {/* Chat Stream */}
        <div className="cosmic-scroll flex-1 overflow-y-auto space-y-4 pr-1 max-h-[45dvh] sm:max-h-[55dvh]">
          {chat.length === 0 ? (
            <div className="space-y-4 py-2">
              <div className="ml-auto max-w-[85%] w-fit rounded-2xl rounded-tr-sm bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-6px_rgba(47,107,255,0.6)]">
                Plan my day for today, {userName}
              </div>
              <div className="mr-auto max-w-[92%] rounded-2xl rounded-tl-sm border border-indigo-400/20 bg-white/[0.045] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <SparklesIcon size={14} />
                  <span>LifePilot Copilot</span>
                </div>
                <p className="text-sm text-slate-200">
                  Ready whenever you are! Tap a suggestion chip below or ask me to:
                </p>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {[
                    'Build a realistic time-blocked schedule for today',
                    'Create tasks, reminders, or project steps automatically',
                    'Coach your career roadmap, content ideas, or blog outline',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-cyan-500/25 text-cyan-300">
                        <CheckIcon size={11} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {chat.map((m, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24 }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      m.role === 'user'
                        ? 'rounded-tr-sm bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-[0_8px_24px_-6px_rgba(47,107,255,0.55)]'
                        : 'rounded-tl-sm border border-indigo-400/20 bg-white/[0.05] text-slate-100'
                    }`}
                  >
                    {m.content}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {busy && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mr-auto inline-flex items-center gap-2 rounded-2xl border border-indigo-400/20 bg-white/[0.04] px-4 py-2.5 text-xs text-cyan-200"
            >
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>LifePilot is thinking…</span>
            </motion.div>
          )}
          <div ref={endRef} />
        </div>

        {/* Status messages */}
        <div className="space-y-2 pt-3">
          {note && (
            <p role="status" className="text-xs text-emerald-300 px-1">
              {note}
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs text-rose-300 px-1">
              {error}
            </p>
          )}

          {/* Suggestion Chips */}
          <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 pb-1">
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={busy}
                onClick={() => void send(chip.prompt)}
                className="shrink-0 rounded-full border border-indigo-400/20 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/45 hover:bg-cyan-500/12 hover:text-white disabled:opacity-50"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Voice + Message Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void send(text)
            }}
            className="flex items-center gap-2 rounded-2xl border border-indigo-400/25 bg-[#090f28]/90 p-1.5"
          >
            <button
              type="button"
              onClick={startVoice}
              aria-label="Speak message"
              title="Voice input"
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                listening
                  ? 'bg-cyan-500/30 text-cyan-200 ring-2 ring-cyan-400/60'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <MicIcon size={17} />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={4000}
              required
              placeholder="Type your message..."
              aria-label="Message LifePilot"
              className="w-full bg-transparent px-2 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !text.trim()}
              aria-label="Send message"
              className="btn-cosmic !min-h-10 !px-4 shrink-0"
            >
              <SendIcon size={15} />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </motion.section>

      {/* Daily Check-in Modal */}
      <ModalDialog
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        title="Daily Check-in"
      >
        <form onSubmit={submitCheckin} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="checkin-mood" className="block text-xs font-medium text-slate-300">
              How do you feel right now?
            </label>
            <input
              id="checkin-mood"
              name="mood"
              maxLength={100}
              placeholder="Focused, tired, energized..."
              className="cosmic-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="checkin-energy" className="block text-xs font-medium text-slate-300">
                Energy level
              </label>
              <select
                id="checkin-energy"
                name="energy"
                defaultValue="medium"
                className="cosmic-select"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="checkin-hours" className="block text-xs font-medium text-slate-300">
                Free hours today
              </label>
              <input
                id="checkin-hours"
                name="hours"
                type="number"
                min="0"
                max="18"
                step="0.5"
                required
                defaultValue="4"
                className="cosmic-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCheckinOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-cosmic">
              Plan from Check-in
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
