import { motion } from 'framer-motion'
import { ArrowRight, Brain, Cpu, GitBranch, Shield, Sparkles, Workflow } from 'lucide-react'
import { Link } from 'react-router-dom'

const AGENTS = [
  { label: 'Supervisor', x: 50, y: 18 },
  { label: 'Planner', x: 22, y: 38 },
  { label: 'Research', x: 78, y: 38 },
  { label: 'Analyst', x: 30, y: 62 },
  { label: 'Coding', x: 70, y: 62 },
  { label: 'Critic', x: 50, y: 50 },
  { label: 'Synthesis', x: 50, y: 84 },
]

const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 5], [1, 3], [2, 4], [3, 6], [4, 6], [5, 6], [1, 5], [2, 5],
]

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="px-6 pt-24 pb-20">
        <div className="mx-auto max-w-7xl grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 glass px-3 py-1 rounded-full text-tech"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
              Multi-Agent Orchestration Platform
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-6 text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05]"
            >
              A network of
              <br />
              <span className="bg-gradient-to-r from-violet-300 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                specialized AI agents
              </span>
              <br />
              reasoning together.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="mt-6 text-zinc-400 max-w-lg leading-relaxed"
            >
              Agentic Mesh decomposes complex requests, routes them to specialized agents, coordinates
              execution, critiques outputs, and synthesizes a reliable answer — every step observable.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mt-8 flex items-center gap-3"
            >
              <Link
                to="/command"
                className="group inline-flex items-center gap-2 rounded-md bg-violet-600 hover:bg-violet-500 transition-colors px-5 py-2.5 text-sm font-medium text-white glow-violet"
              >
                Open Command Center
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                to="/network"
                className="inline-flex items-center gap-2 rounded-md glass glass-hover px-5 py-2.5 text-sm font-medium text-zinc-200"
              >
                View agent network
              </Link>
            </motion.div>

            <div className="mt-12 grid grid-cols-3 gap-4 max-w-lg">
              {[
                { k: '9', l: 'Specialized agents' },
                { k: '3', l: 'Memory layers' },
                { k: '7', l: 'Permissioned tools' },
              ].map((m) => (
                <div key={m.l} className="glass rounded-lg p-3">
                  <div className="text-2xl font-semibold text-violet-200">{m.k}</div>
                  <div className="text-tech mt-1">{m.l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Agent network viz */}
          <div className="relative aspect-square max-w-[560px] mx-auto w-full">
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
              <defs>
                <radialGradient id="nodeGlow">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                </radialGradient>
              </defs>
              {EDGES.map(([a, b], i) => (
                <motion.line
                  key={i}
                  x1={AGENTS[a].x}
                  y1={AGENTS[a].y}
                  x2={AGENTS[b].x}
                  y2={AGENTS[b].y}
                  stroke="rgba(168,85,247,0.25)"
                  strokeWidth="0.3"
                  initial={{ pathLength: 0, opacity: 0 } as any}
                  animate={{ pathLength: 1, opacity: 1 } as any}
                  transition={{ duration: 1.2, delay: i * 0.06 }}
                />
              ))}
              {AGENTS.map((a, i) => (
                <g key={a.label}>
                  <circle cx={a.x} cy={a.y} r="6" fill="url(#nodeGlow)" opacity="0.35" />
                  <motion.circle
                    cx={a.x}
                    cy={a.y}
                    r="2.2"
                    fill="#0a0512"
                    stroke="#a855f7"
                    strokeWidth="0.35"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.4, delay: 0.3 + i * 0.08 }}
                  />
                  <motion.text
                    x={a.x}
                    y={a.y + 7}
                    textAnchor="middle"
                    className="fill-violet-200/70 font-mono"
                    style={{ fontSize: '1.9px', letterSpacing: '0.15em', textTransform: 'uppercase' }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 + i * 0.05 }}
                  >
                    {a.label}
                  </motion.text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-tech mb-6">— System capabilities</div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: GitBranch, t: 'Intelligent routing', d: 'Supervisor analyzes intent and dispatches tasks to specialized agents.' },
              { icon: Workflow, t: 'Parallel execution', d: 'Independent subtasks run concurrently via LangGraph Send fan-out.' },
              { icon: Shield, t: 'Safety enforcement', d: 'Explicit policy module gates input, tool intent, and output.' },
              { icon: Brain, t: 'Multi-layer memory', d: 'Short-term state, long-term semantic recall, and episodic history.' },
              { icon: Cpu, t: 'Provider agnostic', d: 'Groq, OpenAI, or local — same interface, zero agent code changes.' },
              { icon: Sparkles, t: 'Critic revision loop', d: 'Bounded critique cycle revises plans when quality gaps appear.' },
              { icon: GitBranch, t: 'Real observability', d: 'Every agent run, tool call, and node transition is traced.' },
              { icon: Shield, t: 'Human checkpoints', d: 'Sensitive tool actions require explicit approval before execution.' },
            ].map((c) => (
              <motion.div
                key={c.t}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="glass rounded-lg p-5 glass-hover"
              >
                <c.icon className="w-5 h-5 text-violet-300" />
                <div className="mt-3 font-medium text-sm text-zinc-100">{c.t}</div>
                <div className="mt-1.5 text-xs text-zinc-500 leading-relaxed">{c.d}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech stack */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-7xl glass rounded-xl p-8">
          <div className="text-tech mb-4">— Built with</div>
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-zinc-400">
            {['FastAPI', 'LangGraph', 'PostgreSQL', 'Redis', 'Qdrant', 'React', 'TypeScript', 'React Flow', 'Framer Motion', 'Docker'].map((t) => (
              <span key={t} className="font-mono text-xs">{t}</span>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}