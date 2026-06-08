export type AgentActionRisk = 'low' | 'medium' | 'sensitive'

export interface AgentPoint {
  x: number
  y: number
}

export type AgentKeyName = 'enter' | 'search' | 'delete' | 'tab' | 'volume_up' | 'volume_down' | 'power'

export type AgentAction =
  | { type: 'tap'; x: number; y: number; reason: string; risk?: AgentActionRisk }
  | { type: 'swipe'; from: AgentPoint; to: AgentPoint; durationMs?: number; reason: string; risk?: AgentActionRisk }
  | { type: 'input_text'; text: string; reason: string; risk?: AgentActionRisk }
  | { type: 'set_clipboard'; text: string; paste?: boolean; reason: string; risk?: AgentActionRisk }
  | { type: 'paste'; reason: string; risk?: AgentActionRisk }
  | { type: 'key'; key: AgentKeyName; reason: string; risk?: AgentActionRisk }
  | { type: 'back'; reason: string; risk?: AgentActionRisk }
  | { type: 'home'; reason: string; risk?: AgentActionRisk }
  | { type: 'open_url'; url: string; reason: string; risk?: AgentActionRisk }
  | { type: 'launch'; packageName: string; reason: string; risk?: AgentActionRisk }
  | { type: 'wait'; durationMs: number; reason: string; risk?: AgentActionRisk }
  | { type: 'note'; message: string; reason: string; risk?: AgentActionRisk }
  | { type: 'take_over'; reason: string }
  | { type: 'done'; summary: string }

export interface AgentActionImageBounds {
  imageWidth: number
  imageHeight: number
}

export interface ValidatedAgentAction {
  id: string
  action: AgentAction
}

