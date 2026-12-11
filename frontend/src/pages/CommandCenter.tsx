import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CornerDownLeft, Loader2, Square, RotateCw, Sparkles } from 'lucide-react'
import { useWorkflow } from '../hooks/useWorkflow'
import type { AgentEvent } from '../types'

function eventLabel(ev: AgentEvent): { who: string; what: string; tone: string; isRunning: boolean } | null {
  if (ev.type === 'workflow' && ev.status === 'started') return { who: 'mesh', what: 'workflow started', tone: 'text-zinc-400', isRunning: false }
  if (ev.type === 'workflow' && ev.status === 'completed') return { who: 'mesh', what: 'workflow completed', tone: 'text-emerald-400', isRunning: false }
  if (ev.type === 'workflow' && ev.status === 'failed') return { who: 'mesh', what: `failed: ${ev.error}`, tone: 'text-red-400', isRunning: false }
  if (ev.type === 'node') return { who: ev.node!, what: ev.status!, tone: 'text-violet-300', isRunning: ev.status === 'running' }
  
  if (ev.type === 'agent' && ev.status === 'running') {
    const t = ev.task ? ` · ${ev.task.slice(0, 40)}...` : ''
    return { who: ev.agent!, what: `running${t}`, tone: 'text-amber-300', isRunning: true }
  }
  if (ev.type === 'agent' && ev.status === 'completed') return { who: ev.agent!, what: 'completed', tone: 'text-emerald-400', isRunning: false }
  
  if (ev.type === 'tool') {
    if (ev.status === 'running') return { who: `[tool] ${ev.tool}`, what: `running...`, tone: 'text-blue-400', isRunning: true }
    if (ev.status === 'completed') return { who: `[tool] ${ev.tool}`, what: `completed (${ev.duration_ms}ms)`, tone: 'text-blue-300', isRunning: false }
  }
  return null
}

export default function CommandCenter() {
  const [input, setInput] = useState('Research renewable energy, analyze its economic impact, and prepare a summary report.')
  const { running, events, result, error, start, stop, workflowId } = useWorkflow()
  const [lastRequest, setLastRequest] = useState('')

  const submit = () => {
    if (!input.trim() || running) return
    setLastRequest(input.trim())
    start(input.trim())
  }

  const retry = () => lastRequest && start(lastRequest)

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 flex items-center gap-2">
            Command Center
            {running && <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />}
          </h1>
          <p className="text-xs text-zinc-500 mt-1 font-mono">
            {workflowId ? `workflow ${workflowId.slice(0, 8)}` : 'ready'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {running && (
            <motion.button 
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={stop} 
              className="text-xs flex items-center gap-1.5 glass px-3 py-1.5 rounded-md hover:bg-red-500/10 text-zinc-300 transition-colors"
            >
              <Square className="w-3 h-3 text-red-400" /> Stop
            </motion.button>
          )}
          {result && !running && (
            <motion.button 
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={retry} 
              className="text-xs flex items-center gap-1.5 glass px-3 py-1.5 rounded-md hover:bg-white/[0.08] text-zinc-300 transition-colors"
            >
              <RotateCw className="w-3 h-3" /> Retry
            </motion.button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Chat Side */}
        <div className="lg:col-span-3 space-y-4">
          <div className="glass rounded-xl p-4 min-h-[320px] flex flex-col relative overflow-hidden">
            {/* Scanning Line Animation when running */}
            {running && (
              <motion.div
                initial={{ top: '-10%' }}
                animate={{ top: '110%' }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
                className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-violet-500/50 to-transparent shadow-[0_0_15px_rgba(var(--accent),0.8)] z-0 pointer-events-none"
              />
            )}

            <div className="relative z-10 flex-1 flex flex-col">
              {lastRequest && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="mb-4 flex justify-end">
                  <div className="max-w-[85%] rounded-lg bg-violet-600/15 border border-violet-500/20 px-4 py-2.5 text-sm text-zinc-100 shadow-[inset_0_0_15px_rgba(var(--accent),0.1)]">
                    {lastRequest}
                  </div>
                </motion.div>
              )}
              
              {error && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-xs text-red-400 font-mono glass rounded-md p-3 border-red-500/20 mb-4">
                  error: {error}
                </motion.div>
              )}

              {result ? (
                <motion.div 
                  initial={{ opacity: 0, filter: 'blur(10px)' }} 
                  animate={{ opacity: 1, filter: 'blur(0px)' }} 
                  transition={{ duration: 0.5 }}
                  className="rounded-lg glass p-5 text-sm whitespace-pre-wrap leading-relaxed text-zinc-200 flex-1 border-violet-500/20"
                >
                  {result.final_response}
                </motion.div>
              ) : running ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3">
                  <motion.div 
                    animate={{ rotate: 360 }} 
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-8 h-8 rounded-full border-2 border-violet-500/30 border-t-violet-500"
                  />
                  <div className="text-xs text-violet-300/60 font-mono animate-pulse">
                    orchestrating agents...
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-zinc-600 font-mono">
                  await input sequence
                </div>
              )}
            </div>
          </div>

          {/* Input Box */}
          <motion.div 
            animate={running ? { borderColor: 'rgba(var(--accent), 0.3)' } : { borderColor: 'rgba(255,255,255,0.06)' }}
            className="glass rounded-xl p-2 flex items-end gap-2 transition-all duration-500 shadow-[0_0_20px_rgba(0,0,0,0.5)] focus-within:shadow-[0_0_30px_rgba(var(--accent),0.2)] focus-within:border-violet-500/50"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              rows={3}
              disabled={running}
              className="flex-1 bg-transparent resize-none px-3 py-2 text-sm outline-none placeholder:text-zinc-600 text-zinc-100 font-mono"
              placeholder="> Describe a complex task..."
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={submit}
              disabled={running || !input.trim()}
              className="rounded-md bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-600 transition-all duration-300 p-3 glow-accent"
            >
              <CornerDownLeft className="w-4 h-4 text-white" />
            </motion.button>
          </motion.div>
        </div>

        {/* Agent Activity Side */}
        <div className="lg:col-span-2">
          <div className="glass rounded-xl p-4 h-full min-h-[400px] border-l-2 border-l-violet-500/30">
            <div className="text-tech mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
              — live agent activity
            </div>
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto font-mono text-[11px] pr-2 custom-scrollbar">
              <AnimatePresence initial={false}>
                {events.map((ev, i) => {
                  const label = eventLabel(ev)
                  if (!label) return null
                  
                  return (
                    <motion.div
                      key={i}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-start gap-2 py-1 ${label.isRunning ? 'bg-white/[0.02] rounded px-1' : ''}`}
                    >
                      <span className="text-zinc-600 w-4 shrink-0 text-right opacity-50">{String(i + 1).padStart(2, '0')}</span>
                      <div className="flex flex-col">
                        <span className={`${label.isRunning ? 'text-amber-300' : 'text-violet-300'} font-semibold`}>
                          {label.who}
                        </span>
                        <span className={`${label.tone} mt-0.5 opacity-80`}>
                          {label.what}
                        </span>
                      </div>
                      {label.isRunning && (
                        <span className="ml-auto text-[9px] text-amber-500 animate-pulse border border-amber-500/30 px-1 rounded">RUN</span>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              {events.length === 0 && (
                <div className="text-zinc-600 text-center py-12 opacity-50">system idle</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}