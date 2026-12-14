import { useCallback, useEffect, useRef, useState } from 'react'
import { createWorkflow, eventsUrl, getSnapshot, headers, runWorkflow } from '../lib/api'
import type { AgentEvent, WorkflowResult } from '../types'

type State = {
  workflowId: string | null
  running: boolean
  events: AgentEvent[]
  result: WorkflowResult | null
  error: string | null
}

const initial: State = {
  workflowId: null,
  running: false,
  events: [],
  result: null,
  error: null,
}

export function useWorkflow() {
  const [state, setState] = useState<State>(initial)
  const abortRef = useRef<AbortController | null>(null)

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setState((s) => ({ ...s, running: false }))
  }, [])

  useEffect(() => stop, [stop])

  const start = useCallback(
    async (request: string) => {
      stop()
      const controller = new AbortController()
      abortRef.current = controller
      setState({ ...initial, running: true })

      try {
        const { workflow_id } = await createWorkflow(request)
        setState((s) => ({ ...s, workflowId: workflow_id }))

        await runWorkflow(workflow_id, request)

        const res = await fetch(eventsUrl(workflow_id), {
          headers: headers(),
          signal: controller.signal,
        })

        if (!res.ok || !res.body) {
          throw new Error(`Event stream failed (${res.status})`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        const processBlock = (block: string) => {
          const lines = block.split('\n')
          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()
            if (!payload || payload === '{}') continue

            try {
              const ev = JSON.parse(payload) as AgentEvent
              setState((s) => ({ ...s, events: [...s.events, ev] }))

              if (ev.type === 'workflow' && ev.status === 'completed') {
                getSnapshot(workflow_id).then((snap) => {
                  setState((s) => ({
                    ...s,
                    running: false,
                    result: snap.result ?? s.result,
                  }))
                })
              }

              if (ev.type === 'workflow' && ev.status === 'failed') {
                setState((s) => ({
                  ...s,
                  running: false,
                  error: ev.error ?? 'workflow failed',
                }))
                controller.abort()
              }
            } catch {
              // ignore malformed line / keepalive
            }
          }
        }

        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })

          const parts = buffer.split('\n\n')
          buffer = parts.pop() ?? ''
          for (const part of parts) processBlock(part)
        }

        if (buffer.trim()) processBlock(buffer)
      } catch (e) {
        const err = e as Error
        if (err.name === 'AbortError') return
        setState((s) => ({ ...s, running: false, error: err.message }))
      }
    },
    [stop],
  )

  return { ...state, start, stop }
}