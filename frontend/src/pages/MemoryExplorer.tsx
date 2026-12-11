import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Brain, Trash2, Search } from 'lucide-react'
import { listMemories, deleteMemory, type Memory } from '../lib/api'

export default function MemoryExplorer() {
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const data = await listMemories()
      setMemories(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id: string) => {
    try {
      await deleteMemory(id)
      setMemories((m) => m.filter((x) => x.id !== id))
    } catch (e) {
      console.error(e)
    }
  }

  const filtered = memories.filter((m) =>
    m.content.toLowerCase().includes(filter.toLowerCase()) ||
    m.kind.toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Memory Explorer</h1>
          <p className="text-xs text-zinc-500 mt-1 font-mono">Long-term & Episodic memories</p>
        </div>
        <div className="glass rounded-md flex items-center gap-2 px-3 py-1.5 w-64">
          <Search className="w-3.5 h-3.5 text-zinc-500" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search memories..."
            className="bg-transparent text-sm outline-none w-full placeholder:text-zinc-600"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-zinc-500 font-mono">loading...</div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-xl p-8 text-center text-zinc-500 text-sm">
          No memories found. Run a workflow in Command Center to generate episodic memory.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-4 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="mt-1 p-1.5 rounded-md bg-violet-500/10 text-violet-300">
                  <Brain className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono uppercase tracking-wider text-violet-300">
                      {m.kind}
                    </span>
                    <span className="text-[10px] text-zinc-600">
                      {new Date(m.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed max-w-3xl">
                    {m.content}
                  </div>
                  {m.workflow_id && (
                    <div className="text-[10px] text-zinc-600 font-mono mt-2">
                      workflow: {m.workflow_id.slice(0, 8)}
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => handleDelete(m.id)}
                className="p-2 rounded-md hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors"
                title="Delete memory"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}