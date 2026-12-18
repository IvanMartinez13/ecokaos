import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,
  startMission,
  decide,
  continueGame,
  resolveInvestigation,
  restoreGame,
} from '../src/utils/engine.ts'
import { getCase } from '../src/utils/ecoheat.ts'
import { getGameMissions, getGameMission } from '../src/data/expanded.ts'
import { applyDirector, getDirectorTask } from '../src/utils/director.ts'
import { validateMission, validateOutcome } from '../src/utils/director-schema.ts'

test('clean campaign has zero EcoHeat and completes normally', () => {
  let game = newGame('rancio')!
  game = continueGame(decide(startMission(game, 'rancio-1'), 'educate'))
  game = continueGame(decide(startMission(game, 'rancio-2'), 'basic'))
  assert.equal(game.phase, 'results')
  assert.equal(game.ecoHeat, 0)
  assert.equal(game.investigations.length, 0)
})

test('minor concern remains an indication and documentation archives it', () => {
  let game = decide(startMission(newGame('rancio')!, 'rancio-1'), 'ignore')
  assert.equal(game.ecoHeat, 1)
  assert.equal(getCase(game)?.confirmed, false)
  assert.equal(getCase(game)?.evidence[0].kind, 'indicio')
  game = continueGame(game)
  assert.equal(game.phase, 'investigation')
  assert.equal(continueGame(game), game)
  game = resolveInvestigation(game, 'documents')
  assert.equal(getCase(game)?.status, 'dismissed')
  assert.equal(getCase(game)?.confirmed, false)
  assert.equal(game.ecoHeat, 0)
  assert.equal(resolveInvestigation(game, 'documents'), game)
})

test('confirmed violation can be corrected; evidence and costs persist', () => {
  let game = continueGame(decide(startMission(newGame('pachuli')!, 'pachuli-2'), 'keep'))
  assert.equal(game.ecoHeat, 2)
  const before = game.stats.economy
  game = resolveInvestigation(game, 'correct')
  const item = getCase(game)!
  assert.equal(item.status, 'corrected')
  assert.equal(item.confirmed, true)
  assert.equal(item.evidence.filter((e) => e.kind === 'verificada').length, 2)
  assert.equal(game.stats.economy, before - 5)
  assert.equal(game.ecoHeat, 1)
  assert.equal(resolveInvestigation(game, 'correct'), game)
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(game))), JSON.parse(JSON.stringify(game)))
})

test('unfunded correction is refused; grave repeat violation and evidence trigger detention', () => {
  let game = continueGame(decide(startMission(newGame('pachuli')!, 'pachuli-2'), 'keep'))
  game = resolveInvestigation(game, 'sanction')
  assert.equal(game.ecoHeat, 3)
  game = continueGame(game)
  game = startMission(game, 'pachuli-1')
  assert.equal(game.phase, 'mission')
  game = decide(game, 'irregular')
  assert.equal(game.ecoHeat, 4)
  assert.equal(getCase(game)?.confirmed, false)
  assert.equal(getCase(game)?.priorConfirmed, 1)
  game = continueGame(game)
  const poor = { ...game, stats: { ...game.stats, economy: 1 } }
  assert.equal(resolveInvestigation(poor, 'correct'), poor)
  game = resolveInvestigation(game, 'documents')
  assert.equal(game.phase, 'detention')
  assert.equal(game.ecoHeat, 5)
  assert.equal(getCase(game)?.confirmed, true)
  assert.ok(game.failure)
  assert.equal(resolveInvestigation(game, 'sanction'), game)
  game = continueGame(game)
  assert.equal(game.phase, 'results')
  assert.equal(game.ecoHeat, 5)
})

test('first grave infringement is sanctionable without detention', () => {
  let game = continueGame(decide(startMission(newGame('pachuli')!, 'pachuli-1'), 'irregular'))
  game = resolveInvestigation(game, 'sanction')
  assert.equal(getCase(game)?.status, 'sanctioned')
  assert.equal(game.ecoHeat, 4)
})

test('expanded campaign unlocks later missions with deterministic events and director fallback', () => {
  let game = newGame('rancio', 'expanded')!
  assert.equal(getGameMissions(game).length, 2)
  assert.equal(startMission(game, 'rancio-3'), game)
  game = startMission(game, 'rancio-1')
  const task = getDirectorTask(game)!
  const mission = getGameMission(game, task.missionId!)!
  const invalid = { title: 'X', context: 'Y', alternatives: [{ id: 'unknown', title: 'Z', narrative: 'W' }] }
  assert.equal(validateMission(invalid, mission), false)
  game = applyDirector(game, task, invalid)
  assert.equal(game.missionSources[mission.id], 'local')
  assert.equal(getGameMission(game, mission.id)?.decisions.length, 3)
  game = continueGame(decide(game, 'educate'))
  game = startMission(game, 'rancio-2')
  game = decide(game, 'basic')
  assert.ok(game.history.at(-1)?.event)
  const outcome = getDirectorTask(game)!
  assert.equal(validateOutcome({ headline: 'invalid' }), false)
  game = applyDirector(game, outcome, null)
  assert.equal(game.history.at(-1)?.narrativeSource, 'local')
  assert.ok(game.history.at(-1)?.news.facts?.length)
  game = continueGame(game)
  assert.equal(game.phase, 'map')
  assert.equal(getGameMissions(game).length, 3)
  assert.equal(startMission(game, 'rancio-4'), game)
  game = startMission(game, 'rancio-3')
  const third = getGameMission(game, 'rancio-3')!
  const valid = {
    title: 'Una visita al portal',
    context: 'El inspector revisa el edificio.',
    alternatives: third.decisions.map((d) => ({ id: d.id, title: d.title, narrative: 'Relato.' })),
  }
  game = applyDirector(game, getDirectorTask(game)!, valid)
  assert.equal(game.missionSources['rancio-3'], 'ai')
  assert.equal(getGameMission(game, 'rancio-3')?.title, valid.title)
  assert.deepEqual(getGameMission(game, 'rancio-3')?.decisions[0].changes, third.decisions[0].changes)
  game = continueGame(decide(game, 'audit'))
  game = continueGame(decide(startMission(game, 'rancio-4'), 'repair'))
  assert.equal(game.phase, 'results')
  assert.equal(game.history.length, 4)
  assert.equal(game.ecoHeat, 0)
  game = applyDirector(game, getDirectorTask(game)!, null)
  assert.ok(game.summary)
  assert.equal(game.summarySource, 'local')
})

test('director stores and restores a validated learning message with local fallback', () => {
  const game = decide(startMission(newGame('rancio')!, 'rancio-1'), 'educate')
  const task = getDirectorTask(game)!
  const response = {
    consequence: 'La participación aumenta.',
    education: 'La señalización facilita la separación y reduce errores.',
    headline: 'Los vecinos reciclan',
    subtitle: 'Un esfuerzo compartido',
    article: 'La comunidad participa en la separación.',
    impact: 'Moderado',
    dialogue: 'Pepa informa desde el portal.',
    eventTitle: '',
    eventDescription: '',
  }
  assert.equal(validateOutcome(response), true)
  assert.equal(validateOutcome({ ...response, education: '' }), false)
  assert.equal(validateOutcome({ ...response, education: 'a'.repeat(601) }), false)
  const updated = applyDirector(game, task, response)
  assert.equal(updated.history[0].education, response.education)
  assert.equal(restoreGame(JSON.parse(JSON.stringify(updated))).history[0].education, response.education)
  const fallback = applyDirector(game, task, null)
  assert.equal(fallback.history[0].education, getGameMission(game, 'rancio-1')!.decisions[1].education)
})
