export type StatKey = 'economy' | 'environment' | 'legal' | 'reputation' | 'wellbeing'
export type GameStats = Record<StatKey, number>
export type ZoneId = 'political' | 'residential' | 'industrial' | 'technology' | 'nature'
export type Screen = 'menu' | 'help' | 'characters' | GamePhase
export type GamePhase = 'map' | 'mission' | 'consequence' | 'investigation' | 'detention' | 'results'
export type GameMode = 'classic' | 'expanded'
export type NarrativeSource = 'ai' | 'local'

export interface Character {
  id: string
  name: string
  role: string
  description: string
  personality: string
  strength: string
  weakness: string
  initialStats: GameStats
  portrait: number
  accent: string
}

export interface DelayedEffect {
  description: string
  changes: GameStats
}

export interface NewsEvent {
  headline: string
  description: string
  impact: 'Moderado' | 'Alto' | 'Crítico'
  affected: StatKey[]
  subtitle?: string
  mentioned?: string
  facts?: string[]
}

export interface Decision {
  id: string
  title: string
  description: string
  changes: GameStats
  consequence: string
  delayed?: DelayedEffect
  news: NewsEvent
  education: string
  narrative?: string
}

export interface Mission {
  id: string
  characterId: string
  zone: ZoneId
  title: string
  context: string
  decisions: readonly [Decision, Decision, Decision]
}

export interface Consequence {
  missionId: string
  decisionId: string
  before: GameStats
  after: GameStats
  appliedChanges: GameStats
  news: NewsEvent
  aiReason?: string
  narrative?: string
  journalistDialogue?: string
  education?: string
  narrativeSource?: NarrativeSource
  event?: UnexpectedEvent
  delayedApplied?: { description: string; changes: GameStats }
}

export type Severity = 'minor' | 'moderate' | 'grave'
export type CaseStatus = 'suspected' | 'dismissed' | 'corrected' | 'sanctioned' | 'detained'
export type CaseResponse = 'documents' | 'correct' | 'sanction'
export interface Evidence {
  id: string
  description: string
  kind: 'indicio' | 'verificada'
  verifiable: boolean
}
export interface Investigation {
  id: string
  missionId: string
  decisionId: string
  allegation: string
  severity: Severity
  evidence: Evidence[]
  status: CaseStatus
  confirmed: boolean
  priorConfirmed: number
  response?: CaseResponse
  resolution?: string
  changes?: GameStats
  openingDialogue?: string
  openingSource?: NarrativeSource
  resolutionDialogue?: string
  resolutionSource?: NarrativeSource
}

export interface UnexpectedEvent {
  title: string
  description: string
  changes: GameStats
}

export interface GameState {
  characterId: string
  stats: GameStats
  phase: GamePhase
  activeMissionId: string | null
  history: Consequence[]
  pending: { missionId: string; effect: DelayedEffect }[]
  failure: string | null
  mode: GameMode
  missionVariants: Mission[]
  missionSources: Record<string, NarrativeSource>
  ecoHeat: number
  investigations: Investigation[]
  summary?: string
  summarySource?: NarrativeSource
}
