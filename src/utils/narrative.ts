import type { Decision, GameStats, Mission, NewsEvent, StatKey } from '../types/index.ts'

// Base news is used immediately and remains available if the Director IA fails.
export interface NarrativeProvider {
  news(mission: Mission, decision: Decision, appliedChanges: GameStats): NewsEvent
}

export const scriptedNarrative: NarrativeProvider = {
  news(_mission, decision, appliedChanges) {
    return {
      ...decision.news,
      affected: (Object.keys(appliedChanges) as StatKey[]).filter((key) => appliedChanges[key] !== 0),
    }
  },
}

export const createNews = (mission: Mission, decision: Decision, changes: GameStats) =>
  scriptedNarrative.news(mission, decision, changes)
