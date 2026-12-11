export type AgentEvent = {
  type: 'workflow' | 'node' | 'agent' | 'tool'
  status?: string
  node?: string
  agent?: string
  tool?: string
  input?: any
  duration_ms?: number
  task?: string
  task_id?: string
  output?: string
  plan?: PlanItem[]
  needs_revision?: boolean
  feedback?: string
  ok?: boolean
  count?: number
  revision?: number
  error?: string
  final_response?: string
  workflow_id?: string
  execution_id?: string
  ts?: number
}

export type PlanItem = {
  id: string
  agent: string
  task: string
  status: string
}

export type WorkflowResult = {
  final_response: string
  revision_count: number
  plan: PlanItem[]
  agent_results: { agent: string; task_id: string | null; output: string }[]
}

export type WorkflowSnapshot = {
  workflow_id: string
  events: AgentEvent[]
  result: WorkflowResult | null
}

export type NodeStatus = 'idle' | 'running' | 'completed' | 'failed'
