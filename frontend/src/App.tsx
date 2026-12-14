import { Route, Routes, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import CommandCenter from './pages/CommandCenter'
import AgentNetwork from './pages/AgentNetwork'
import Stub from './pages/Stub'
import Login from './pages/Login'
import MemoryExplorer from './pages/MemoryExplorer'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('mesh_token')
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/command"
          element={
            <ProtectedRoute>
              <CommandCenter />
            </ProtectedRoute>
          }
        />
        <Route
          path="/network"
          element={
            <ProtectedRoute>
              <AgentNetwork />
            </ProtectedRoute>
          }
        />
        <Route
          path="/memory"
          element={
            <ProtectedRoute>
              <MemoryExplorer />
            </ProtectedRoute>
          }
        />

        <Route
          path="/studio"
          element={
            <Stub
              title="Workflow Studio"
              body="Visual workflow editor, validation, save/load, execution preview."
            />
          }
        />
        <Route
          path="/lab"
          element={
            <Stub
              title="Agent Lab"
              body="Per-agent capability inspection, model config, tool permissions."
            />
          }
        />
        <Route
          path="/observability"
          element={
            <Stub
              title="Observability"
              body="Live metrics from real backend data — durations, token usage, error rates."
            />
          }
        />
        <Route
          path="/settings"
          element={
            <Stub
              title="Settings"
              body="Provider configuration, API key status, theme, memory controls."
            />
          }
        />
      </Route>
    </Routes>
  )
}