import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import CommandCenter from './pages/CommandCenter'
import AgentNetwork from './pages/AgentNetwork'
import Stub from './pages/Stub'
import MemoryExplorer from './pages/MemoryExplorer'
import Login from './pages/Login'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/command" element={<CommandCenter />} />
        <Route path="/network" element={<AgentNetwork />} />
        <Route
          path="/studio"
          element={<Stub title="Workflow Studio" body="Visual workflow editor, validation, save/load, execution preview. Scheduled for Phase 7." />}
        />
        <Route
          path="/memory"
          element={<MemoryExplorer />}
        />
        <Route
          path="/lab"
          element={<Stub title="Agent Lab" body="Per-agent capability inspection, model config, tool permissions, execution stats. Scheduled for Phase 7." />}
        />
        <Route
          path="/observability"
          element={<Stub title="Observability" body="Live metrics from real backend data — durations, token usage, error rates, retries. Scheduled for Phase 7." />}
        />
        <Route
          path="/settings"
          element={<Stub title="Settings" body="Provider configuration, API key status, theme, privacy, tool permissions. Scheduled for Phase 7." />}
        />
        <Route 
          path="/login" 
          element={<Login />} 
        />
      </Route>
    </Routes>
  )
}