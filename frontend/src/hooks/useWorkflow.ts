import { useCallback, useEffect, useRef, useState } from 'react'
import { createWorkflow, eventsUrl, getSnapshot, runWorkflow } from '../lib/api'
import type { AgentEvent, WorkflowResult } from '../types'

type State = {
  workflowId: string | null
  running: boolean
  events: AgentEvent[]
  result: WorkflowResult | null
  error: string | null
}

const initial: State = { workflowId: null, running: false, events: [], result: null, error: null }

export function useWorkflow() {
  const [state, setState] = useState<State>(initial)
  const esRef = useRef<EventSource | null>(null)

  const close = useCallback(() => {
    esRef.current?.close()
    esRef.current = null
  }, [])

  useEffect(() => close, [close])

  const start = useCallback(
    async (request: string) => {
      close()
      setState({ ...initial, running: true })
      try {
        const { workflow_id } = await createWorkflow(request)
        setState((s) => ({ ...s, workflowId: workflow_id }))

        const es = new EventSource(eventsUrl(workflow_id))
        esRef.current = es

        es.onmessage = (msg) => {
          try {
            const ev = JSON.parse(msg.data) as AgentEvent
            setState((s) => ({
              ...s,
              events: [...s.events, ev],
            }))
            if (ev.type === 'workflow' && ev.status === 'completed') {
              setState((s) => ({
                ...s,
                running: false,
                result:
                  ev.final_response !== undefined
                    ? { final_response: ev.final_response, revision_count: 0, plan: [], agent_results: [] }
                    : s.result,
              }))
              // fetch full snapshot for final result
              getSnapshot(workflow_id).then((snap) =>
                setState((s) => ({ ...s, result: snap.result ?? s.result })),
              )
              close()
            }
            if (ev.type === 'workflow' && ev.status === 'failed') {
              setState((s) => ({ ...s, running: false, error: ev.error ?? 'workflow failed' }))
              close()
            }
          } catch {
            /* ignore ping */
          }
        }
        es.onerror = () => {
          // EventSource auto-reconnects; on terminal failure surface an error
          if (esRef.current === es) {
            setState((s) => (s.running ? { ...s, running: false, error: 'stream disconnected' } : s))
          }
        }

        await runWorkflow(workflow_id, request)
      } catch (e) {
        setState((s) => ({ ...s, running: false, error: (e as Error).message }))
        close()
      }
    },
    [close],
  )

  const stop = useCallback(() => {
    close()
    setState((s) => ({ ...s, running: false }))
  }, [close])

  return { ...state, start, stop }
}