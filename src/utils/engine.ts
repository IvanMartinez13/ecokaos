import { getCharacter } from '../data/characters.ts'
import { getGameMission, getGameMissions, missionTarget } from '../data/expanded.ts'
import type {
  CaseResponse,
  GameMode,
  GameStats,
  GameState,
  StatKey,
  UnexpectedEvent,
} from '../types/index.ts'
import { createNews } from './narrative.ts'
import { stats as makeStats } from '../data/characters.ts'
import { calculateHeat, correctionCost, getCase, openInvestigation, reviewInvestigation } from './ecoheat.ts'

export const statKeys: StatKey[] = ['economy', 'environment', 'legal', 'reputation', 'wellbeing']

export function applyChanges(before: GameStats, changes: GameStats): GameStats {
  return Object.fromEntries(
    statKeys.map((key) => [key, Math.max(0, Math.min(100, before[key] + changes[key]))]),
  ) as GameStats
}

export function difference(after: GameStats, before: GameStats): GameStats {
  return Object.fromEntries(statKeys.map((key) => [key, after[key] - before[key]])) as GameStats
}

export function getFailure(stats: GameStats): string | null {
  if (stats.economy === 0 && stats.legal === 0)
    return 'Bahía Verde ha agotado sus recursos y su legitimidad. La intervención de emergencia pone fin a tu mandato.'
  if (stats.economy === 0)
    return 'La caja se ha quedado vacía. La ciudad ya no puede financiar tus proyectos y tu aventura termina en una crisis económica.'
  if (stats.legal === 0)
    return 'El incumplimiento acumulado ha hecho insostenible tu posición. Las autoridades ficticias de Bahía Verde paralizan tu actividad.'
  return null
}

export function newGame(characterId: string, mode: GameMode = 'classic'): GameState | null {
  const character = getCharacter(characterId)
  if (!character) return null
  return {
    characterId,
    stats: { ...character.initialStats },
    phase: 'map',
    activeMissionId: null,
    history: [],
    pending: [],
    failure: null,
    mode,
    missionVariants: [],
    missionSources: {},
    ecoHeat: 0,
    investigations: [],
  }
}

// Each applied effect is written to its originating decision, even if a run ends early.
export function settlePending(game: GameState): GameState {
  let stats = game.stats
  let failure = game.failure
  let history = game.history
  for (const { missionId, effect } of game.pending) {
    const after = applyChanges(stats, effect.changes)
    const changes = difference(after, stats)
    history = history.map((entry) =>
      entry.missionId === missionId
        ? { ...entry, delayedApplied: { description: effect.description, changes } }
        : entry,
    )
    stats = after
    failure ??= getFailure(stats)
  }
  return { ...game, stats, history, failure, pending: [] }
}

export function startMission(game: GameState, missionId: string): GameState {
  const mission = getGameMissions(game).find((item) => item.id === missionId)
  if (
    game.phase !== 'map' ||
    game.failure ||
    mission?.characterId !== game.characterId ||
    game.history.some((entry) => entry.missionId === missionId)
  )
    return game
  const settled = settlePending(game)
  if (settled.failure) return { ...settled, phase: 'results', activeMissionId: null }
  return { ...settled, phase: 'mission', activeMissionId: missionId }
}

export function decide(game: GameState, decisionId: string, aiReason?: string): GameState {
  if (
    game.phase !== 'mission' ||
    !game.activeMissionId ||
    game.history.some((entry) => entry.missionId === game.activeMissionId)
  )
    return game
  const mission = getGameMission(game, game.activeMissionId)
  const decision = mission?.decisions.find((item) => item.id === decisionId)
  if (!mission || mission.characterId !== game.characterId || !decision) return game
  const after = applyChanges(game.stats, decision.changes)
  const appliedChanges = difference(after, game.stats)
  const investigation = openInvestigation(game, mission, decision)
  const investigations = investigation ? [...game.investigations, investigation] : game.investigations
  const event = unexpectedEvent(game, after)
  const finalStats = event ? applyChanges(after, event.changes) : after
  const facts = [
    mission.title + ' · ' + decision.title,
    decision.description,
    ...(investigation
      ? [
          'Se ha abierto ' +
            investigation.id +
            ' por indicios de ' +
            investigation.allegation.toLowerCase() +
            '.',
        ]
      : []),
    ...(event ? [event.description] : []),
  ]
  return {
    ...game,
    phase: 'consequence',
    stats: finalStats,
    failure: getFailure(after) ?? getFailure(finalStats),
    investigations,
    ecoHeat: calculateHeat(investigations),
    history: [
      ...game.history,
      {
        missionId: mission.id,
        decisionId,
        ...(aiReason ? { aiReason } : {}),
        before: game.stats,
        after,
        appliedChanges,
        news: {
          ...createNews(mission, decision, appliedChanges),
          subtitle: mission.title,
          mentioned: getCharacter(game.characterId)!.name,
          facts,
        },
        event: event ? { ...event, changes: difference(finalStats, after) } : undefined,
      },
    ],
    pending: decision.delayed
      ? [...game.pending, { missionId: mission.id, effect: decision.delayed }]
      : game.pending,
  }
}

function unexpectedEvent(game: GameState, after: GameStats): UnexpectedEvent | undefined {
  if (game.mode !== 'expanded' || (game.history.length + 1) % 2 !== 0 || getFailure(after)) return
  return after.environment < 55
    ? {
        title: 'Alerta ambiental inesperada',
        description: 'Un episodio de mala calidad ambiental obliga a activar recursos de emergencia.',
        changes: makeStats(-4, -2, 0, -3, -2),
      }
    : {
        title: 'La ciudadanía se moviliza',
        description: 'La colaboración vecinal aporta recursos y apoyo al proyecto.',
        changes: makeStats(3, 2, 0, 3, 4),
      }
}

export function resolveInvestigation(game: GameState, response: CaseResponse): GameState {
  const item = getCase(game)
  if (game.phase !== 'investigation' || !item || item.status !== 'suspected') return game
  if (!['documents', 'correct', 'sanction'].includes(response)) return game
  if (response === 'correct' && game.stats.economy < correctionCost(item)) return game
  const reviewed = reviewInvestigation(item, response)
  const after = applyChanges(game.stats, reviewed.changes!)
  const resolved = { ...reviewed, changes: difference(after, game.stats) }
  const investigations = game.investigations.map((entry) => (entry.id === item.id ? resolved : entry))
  return {
    ...game,
    stats: after,
    investigations,
    ecoHeat: calculateHeat(investigations),
    phase: reviewed.status === 'detained' ? 'detention' : 'investigation',
    failure:
      reviewed.status === 'detained'
        ? 'Detención en la simulación por ' + reviewed.allegation.toLowerCase() + '. ' + reviewed.resolution
        : (game.failure ?? getFailure(after)),
  }
}

export function continueGame(game: GameState): GameState {
  const investigation = getCase(game)
  if (game.phase === 'consequence' && investigation?.status === 'suspected') {
    return { ...game, phase: 'investigation' }
  }
  if (game.phase === 'investigation' && investigation?.status === 'suspected') return game
  if (game.phase !== 'consequence' && game.phase !== 'investigation' && game.phase !== 'detention')
    return game
  const finished = game.failure || game.history.length >= missionTarget(game)
  if (finished) return { ...settlePending(game), phase: 'results', activeMissionId: null }
  return { ...game, phase: 'map', activeMissionId: null }
}

// Version-one saves contain the original campaign only.
export function restoreGame(game: GameState): GameState {
  const investigations = (game.investigations ?? []).map((item) => ({
    ...item,
    evidence: item.evidence.map((record) => ({
      ...record,
      verifiable:
        record.verifiable ??
        (record.kind === 'verificada' || record.description.startsWith('Registro a verificar: ')),
    })),
  }))
  return {
    ...game,
    mode: game.mode ?? 'classic',
    missionVariants: game.missionVariants ?? [],
    missionSources: game.missionSources ?? {},
    investigations,
    ecoHeat: calculateHeat(investigations),
  }
}

const weights: GameStats = { economy: 0.2, environment: 0.25, legal: 0.25, reputation: 0.15, wellbeing: 0.15 }
export const getScore = (stats: GameStats) =>
  Math.round(statKeys.reduce((score, key) => score + stats[key] * weights[key], 0))

export function getProfile(game: GameState): { title: string; description: string } {
  const s = game.stats
  const choices = game.history.map((entry) =>
    getGameMission(game, entry.missionId)?.decisions.find((decision) => decision.id === entry.decisionId),
  )
  const greenChoices = choices.filter((choice) => choice && choice.changes.environment > 0).length
  const riskyChoices = choices.filter(
    (choice) => choice && (choice.changes.legal < 0 || choice.changes.environment < 0),
  ).length
  if (s.environment < 30 || (riskyChoices > 0 && s.legal < 20))
    return {
      title: 'Desastre ambiental',
      description: 'El coste ambiental y los riesgos acumulados comprometen el futuro de Bahía Verde.',
    }
  if (s.environment >= 70 && s.legal >= 55 && greenChoices === game.history.length)
    return {
      title: 'Visionario sostenible',
      description: game.failure
        ? 'Has defendido los ecosistemas, pero tus ambiciones ambientales han agotado los recursos necesarios para continuar.'
        : 'Has apostado por proteger los ecosistemas y construir beneficios duraderos.',
    }
  if (s.reputation >= 65 && riskyChoices > 0 && s.reputation > s.environment + 15)
    return {
      title: 'Populista de escaparate',
      description: 'Has ganado titulares, pero tus decisiones dejan una factura pendiente.',
    }
  if (s.economy >= 65 && s.economy > s.environment)
    return {
      title: 'Empresario pragmático',
      description: 'Has protegido los recursos financieros, negociando con los límites de la ciudad.',
    }
  return {
    title: 'Líder equilibrado',
    description: 'Has buscado puntos de encuentro entre prosperidad, sociedad y medio ambiente.',
  }
}
