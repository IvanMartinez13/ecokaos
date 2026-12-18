import { getCharacter } from '../data/characters.ts'
import { getGameMission } from '../data/expanded.ts'
import type { GameState, NarrativeSource } from '../types/index.ts'
import { getCase, heatLabels } from './ecoheat.ts'
import { getScore, getProfile } from './engine.ts'
import { validateMission, validateOutcome, validateDialogue, validateSummary } from './director-schema.ts'
import type { DirectorKind } from './director-schema.ts'

export interface DirectorTask {
  kind: DirectorKind
  missionId?: string
  stage?: 'opening' | 'resolution'
}

export function getDirectorTask(game: GameState): DirectorTask | undefined {
  const missionId = game.activeMissionId ?? undefined
  if (game.phase === 'mission' && game.mode === 'expanded' && missionId && !game.missionSources[missionId]) {
    return { kind: 'mission', missionId }
  }
  if (game.phase === 'consequence' && missionId && !game.history.at(-1)?.narrativeSource) {
    return { kind: 'consequence', missionId }
  }
  if (game.phase === 'investigation' || game.phase === 'detention') {
    const item = getCase(game)
    if (item?.status === 'suspected' && !item.openingSource)
      return { kind: 'dialogue', missionId, stage: 'opening' }
    if (item && item.status !== 'suspected' && !item.resolutionSource)
      return { kind: 'dialogue', missionId, stage: 'resolution' }
  }
  if (game.phase === 'results' && !game.summarySource) return { kind: 'summary' }
}

export function directorPayload(game: GameState, task: DirectorTask) {
  return {
    ...task,
    characterId: game.characterId,
    stats: game.stats,
    history: game.history.map((entry) => ({
      missionId: entry.missionId,
      decisionId: entry.decisionId,
      changes: entry.appliedChanges,
      delayed: entry.delayedApplied,
      event: entry.event,
    })),
    investigations: game.investigations.map(
      ({ openingDialogue: _opening, resolutionDialogue: _resolution, ...item }) => item,
    ),
    ecoHeat: game.ecoHeat,
    failure: game.failure,
    score: getScore(game.stats),
    profile: getProfile(game).title,
  }
}

export const localDialogue = (game: GameState, stage: 'opening' | 'resolution') => {
  const item = getCase(game)
  if (!item) return ''
  return stage === 'opening'
    ? 'Tenemos ' +
        item.evidence.length +
        ' registro(s) que revisar en ' +
        item.id +
        '. Aporta documentación o aplica una corrección. La cafetera puede esperar, los informes no.'
    : item.resolution!
}

export function localSummary(game: GameState) {
  const character = getCharacter(game.characterId)!
  const confirmed = game.investigations.filter((item) => item.confirmed).length
  return (
    character.name +
    ' ha completado ' +
    game.history.length +
    ' decisiones con una puntuación de ' +
    getScore(game.stats) +
    '/100. ' +
    getProfile(game).description +
    ' Expedientes con infracción confirmada: ' +
    confirmed +
    '. EcoHeat: ' +
    game.ecoHeat +
    '/5 (' +
    heatLabels[game.ecoHeat] +
    '). ' +
    (game.failure ?? 'Bahía Verde conserva tu legado.')
  )
}

export function applyDirector(game: GameState, task: DirectorTask, value: unknown): GameState {
  const source: NarrativeSource = value == null ? 'local' : 'ai'
  if (task.kind === 'mission' && task.missionId) {
    const mission = getGameMission(game, task.missionId)!
    if (value != null && !validateMission(value, mission)) return applyDirector(game, task, null)
    const narrative = validateMission(value, mission) ? value : null
    const updated = narrative
      ? {
          ...mission,
          title: narrative.title,
          context: narrative.context,
          decisions: mission.decisions.map((decision) => {
            const alternative = narrative.alternatives.find((item) => item.id === decision.id)!
            return { ...decision, title: alternative.title, narrative: alternative.narrative }
          }) as unknown as typeof mission.decisions,
        }
      : mission
    return {
      ...game,
      missionVariants: [...game.missionVariants.filter((m) => m.id !== mission.id), updated],
      missionSources: { ...game.missionSources, [mission.id]: source },
    }
  }
  if (task.kind === 'consequence') {
    if (value != null && !validateOutcome(value)) return applyDirector(game, task, null)
    const narrative = validateOutcome(value) ? value : null
    const history = game.history.map((entry) => {
      if (entry.missionId !== task.missionId) return entry
      const mission = getGameMission(game, entry.missionId)!
      const decision = mission.decisions.find((d) => d.id === entry.decisionId)!
      return {
        ...entry,
        narrativeSource: source,
        narrative: narrative?.consequence ?? decision.consequence,
        education: narrative?.education ?? decision.education,
        journalistDialogue:
          narrative?.dialogue ??
          'Pepa Titular, al pie del cañón. ' + entry.news.headline + '. El historial hablará por sí solo.',
        news: narrative
          ? {
              ...entry.news,
              headline: narrative.headline,
              subtitle: narrative.subtitle,
              description: narrative.article,
              impact: narrative.impact,
            }
          : entry.news,
        event:
          entry.event && narrative?.eventTitle && narrative.eventDescription
            ? { ...entry.event, title: narrative.eventTitle, description: narrative.eventDescription }
            : entry.event,
      }
    })
    return { ...game, history }
  }
  if (task.kind === 'dialogue') {
    if (value != null && !validateDialogue(value)) return applyDirector(game, task, null)
    const stage = task.stage ?? 'opening'
    const dialogue = validateDialogue(value) ? value.dialogue : localDialogue(game, stage)
    return {
      ...game,
      investigations: game.investigations.map((item) =>
        item.missionId === task.missionId
          ? stage === 'opening'
            ? { ...item, openingDialogue: dialogue, openingSource: source }
            : { ...item, resolutionDialogue: dialogue, resolutionSource: source }
          : item,
      ),
    }
  }
  if (value != null && !validateSummary(value)) return applyDirector(game, task, null)
  return {
    ...game,
    summary: validateSummary(value) ? value.summary : localSummary(game),
    summarySource: source,
  }
}

export async function requestDirector(
  game: GameState,
  task: DirectorTask,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await fetch('/api/ai/director', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify(directorPayload(game, task)),
  })
  if (!response.ok) throw new Error('Director IA no disponible')
  return response.json()
}
