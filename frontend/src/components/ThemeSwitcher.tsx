import { useState, useEffect } from 'react'
import { Flame, Terminal, Leaf, Sun } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const THEMES = [
  { id: 'molten', label: 'Molten', icon: Flame },
  { id: 'mono', label: 'Terminal', icon: Terminal },
  { id: 'emerald', label: 'Matrix', icon: Leaf },
  { id: 'light', label: 'Light', icon: Sun },
]

export default function ThemeSwitcher() {
  // Set default to molten
  const [theme, setTheme] = useState('molten')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const ActiveIcon = THEMES.find((t) => t.id === theme)?.icon || Flame

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-2 rounded-md glass glass-hover text-zinc-300"
        title="Change Theme"
      >
        <ActiveIcon className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-40 glass rounded-lg p-1 shadow-2xl z-50"
          >
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id)
                  setOpen(false)
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                  theme === t.id
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
              >
                <t.icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}