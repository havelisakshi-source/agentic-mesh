import { motion } from 'framer-motion'
import { Activity, Brain, Cpu, FlaskConical, Network, Settings, Workflow } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import ThemeSwitcher from './ThemeSwitcher'
import CosmicBackground from './CosmicBackground' // <-- Import

const NAV = [
  { to: '/command', label: 'Command', icon: Activity },
  { to: '/network', label: 'Network', icon: Network },
  { to: '/studio', label: 'Studio', icon: Workflow },
  { to: '/memory', label: 'Memory', icon: Brain },
  { to: '/lab', label: 'Lab', icon: FlaskConical },
  { to: '/observability', label: 'Observability', icon: Cpu },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Layout() {
  const loc = useLocation()
  const isLanding = loc.pathname === '/'

  return (
    <div className="relative min-h-screen bg-ink-950">
      {/* Grid + Particles */}
      <div className="fixed inset-0 grid-bg pointer-events-none opacity-50 z-0" />
      <CosmicBackground /> 

      {!isLanding && (
        <nav className="relative z-20 border-b border-white/[0.06] bg-ink-950/60 backdrop-blur-xl transition-colors duration-500">
          <div className="mx-auto max-w-7xl px-6 h-14 flex items-center justify-between">
            <NavLink to="/" className="flex items-center gap-2 group">
              <motion.div 
                animate={{ rotate: 360 }} 
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="w-7 h-7 rounded-md bg-violet-600 flex items-center justify-center glow-accent group-hover:scale-110 transition-transform"
              >
                <Network className="w-4 h-4 text-white" strokeWidth={2.5} />
              </motion.div>
              <span className="font-semibold tracking-tight text-sm text-zinc-100">Agentic Mesh</span>
            </NavLink>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-1">
                {NAV.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      clsx(
                        'px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-300',
                        isActive
                          ? 'text-violet-300 bg-violet-500/10 shadow-[0_0_15px_rgba(var(--accent),0.2)]'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5',
                      )
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </NavLink>
                ))}
              </div>
              <div className="flex items-center gap-3 pl-4 border-l border-white/10">
                <ThemeSwitcher />
              </div>
            </div>
          </div>
        </nav>
      )}

      <motion.main
        key={loc.pathname}
        initial={{ opacity: 0, y: 15, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative z-10"
      >
        <Outlet />
      </motion.main>
    </div>
  )
}