import { useMemo } from 'react'
import ReactFlow, {
  Background,
  Controls,
  Edge,
  Node,
  Position,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { useLocation } from 'react-router-dom'
import type { AgentEvent, NodeStatus } from '../types'
import clsx from 'clsx'
import { motion } from 'framer-motion'

const BASE_NODES: { id: string; label: string; pos: { x: number; y: number } }[] = [
  { id: 'supervisor', label: 'Supervisor', pos: { x: 400, y: 0 } },
  { id: 'planner', label: 'Planner', pos: { x: 400, y: 120 } },
  { id: 'research', label: 'Research', pos: { x: 100, y: 260 } },
  { id: 'analyst', label: 'Analyst', pos: { x: 400, y: 260 } },
  { id: 'coding', label: 'Coding', pos: { x: 700, y: 260 } },
  { id: 'aggregate', label: 'Aggregate', pos: { x: 400, y: 400 } },
  { id: 'critic', label: 'Critic', pos: { x: 400, y: 520 } },
  { id: 'synthesis', label: 'Synthesis', pos: { x: 400, y: 640 } },
  { id: 'safety', label: 'Safety', pos: { x: 700, y: 520 } },
]

const BASE_EDGES: { source: string; target: string }[] = [
  { source: 'supervisor', target: 'planner' },
  { source: 'planner', target: 'research' },
  { source: 'planner', target: 'analyst' },
  { source: 'planner', target: 'coding' },
  { source: 'research', target: 'aggregate' },
  { source: 'analyst', target: 'aggregate' },
  { source: 'coding', target: 'aggregate' },
  { source: 'aggregate', target: 'critic' },
  { source: 'critic', target: 'synthesis' },
  { source: 'critic', target: 'safety' },
  { source: 'safety', target: 'synthesis' },
]

const STATUS_STYLE: Record<NodeStatus, { ring: string; bg: string; text: string; glow: string }> = {
  idle: { ring: 'border-zinc-700/60', bg: 'bg-ink-900/80', text: 'text-zinc-400', glow: '' },
  running: { 
    ring: 'border-amber-400 shadow-[0_0_30px_-5px_rgba(251,191,36,0.8)]', 
    bg: 'bg-amber-500/[0.1]', 
    text: 'text-amber-200',
    glow: 'animate-pulse'
  },
  completed: { ring: 'border-emerald-400/50', bg: 'bg-emerald-500/[0.05]', text: 'text-emerald-200', glow: '' },
  failed: { ring: 'border-red-400/60', bg: 'bg-red-500/[0.06]', text: 'text-red-200', glow: '' },
}

function computeStatuses(events: AgentEvent[]): Record<string, NodeStatus> {
  const s: Record<string, NodeStatus> = {}
  for (const ev of events) {
    if (ev.type === 'agent' && ev.agent) {
      s[ev.agent] = ev.status === 'completed' ? 'completed' : ev.status === 'running' ? 'running' : s[ev.agent] ?? 'idle'
    }
    if (ev.type === 'node' && ev.node) {
      const key = ev.node
      s[key] = ev.status === 'completed' ? 'completed' : 'running'
    }
    if (ev.type === 'workflow' && ev.status === 'failed') {
      for (const k of Object.keys(s)) if (s[k] === 'running') s[k] = 'failed'
    }
  }
  return s
}

export default function AgentNetwork() {
  const loc = useLocation()
  const events = (loc.state as { events?: AgentEvent[] } | null)?.events ?? []
  const statuses = useMemo(() => computeStatuses(events), [events])

  const nodes: Node[] = BASE_NODES.map((n) => {
    const st = statuses[n.id] ?? 'idle'
    const style = STATUS_STYLE[st]
    return {
      id: n.id,
      position: n.pos,
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      data: {
        label: (
          <div className={`text-center ${style.glow}`}>
            <div className={clsx('font-mono text-[10px] uppercase tracking-[0.18em]', style.text)}>
              {n.label}
            </div>
            <div className="text-[9px] text-zinc-500 mt-0.5 opacity-70">{st}</div>
          </div>
        ),
      },
      style: {
        borderRadius: 8,
        padding: '10px 16px',
        background: 'rgba(10,5,18,0.9)',
        border: '1px solid',
        borderColor: st === 'running' ? '#fbbf24' : st === 'completed' ? 'rgba(52, 211, 153, 0.5)' : 'rgba(255,255,255,0.1)',
        color: '#e5e7eb',
        minWidth: 120,
        boxShadow: st === 'running' ? '0 0 25px rgba(251,191,36,0.4)' : 'none',
        transition: 'all 0.5s ease',
      },
    } as Node
  })

  const edges: Edge[] = BASE_EDGES.map((e, i) => {
    const isActive = statuses[e.source] === 'running' || statuses[e.target] === 'running'
    const isCompleted = statuses[e.source] === 'completed' && statuses[e.target] === 'completed'
    
    return {
      id: `e-${i}`,
      source: e.source,
      target: e.target,
      animated: isActive,
      style: { 
        stroke: isActive ? '#fbbf24' : isCompleted ? 'rgba(52, 211, 153, 0.6)' : 'rgba(168,85,247,0.15)', 
        strokeWidth: isActive ? 2 : 1.2,
        transition: 'all 0.5s ease'
      },
    }
  })

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Agent Network</h1>
        <p className="text-xs text-zinc-500 mt-1 font-mono">
          {events.length > 0
            ? `live from ${events.filter((e) => e.type === 'agent').length} agent events`
            : 'idle topology — run a workflow from Command Center to see live state'}
        </p>
      </div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass rounded-xl h-[720px] overflow-hidden border border-white/10 shadow-2xl relative"
      >
        <ReactFlow nodes={nodes} edges={edges} fitView proOptions={{ hideAttribution: true }}>
          <Background color="rgba(var(--accent),0.1)" gap={28} />
          <Controls className="!bg-ink-900 !border-white/10 !text-white" />
        </ReactFlow>
        
        {/* Overlay Grid/Noise for texture */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
      </motion.div>
    </div>
  )
}