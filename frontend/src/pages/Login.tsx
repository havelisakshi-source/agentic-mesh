import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, register } from '../lib/api'

export default function Login() {
  const [email, setEmail] = useState('test@example.com')
  const [password, setPassword] = useState('password123')
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      if (isRegister) await register(email, password)
      else await login(email, password)
      navigate('/command')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="glass p-8 rounded-xl w-full max-w-md">
        <h2 className="text-2xl font-semibold mb-6">{isRegister ? 'Create Account' : 'Sign In'}</h2>
        {error && <div className="text-red-400 text-sm mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full bg-ink-900 border border-white/10 rounded-md px-3 py-2 text-sm" />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full bg-ink-900 border border-white/10 rounded-md px-3 py-2 text-sm" />
          <button type="submit" className="w-full bg-violet-600 hover:bg-violet-500 text-white rounded-md py-2 text-sm font-medium">
            {isRegister ? 'Register' : 'Login'}
          </button>
        </form>
        <button onClick={() => setIsRegister(!isRegister)} className="text-xs text-violet-300 mt-4 w-full text-center">
          {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
        </button>
      </div>
    </div>
  )
}