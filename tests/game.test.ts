import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characters, stats } from '../src/data/characters.ts'
import { missions, getMissionsFor } from '../src/data/missions.ts'
import {
  applyChanges,
  continueGame,
  decide,
  getFailure,
  getProfile,
  getScore,
  newGame,
  resolveInvestigation,
  startMission,
  statKeys,
} from '../src/utils/engine.ts'
import type { GameState } from '../src/types/index.ts'

function advanceReviewed(game: GameState) {
  let next = continueGame(game)
  if (next.phase === 'investigation') {
    next = resolveInvestigation(next, 'sanction')
    next = continueGame(next)
  }
  return next
}

test('exactly six characters, twelve exclusive missions and thirty-six complete decisions', () => {
  assert.equal(characters.length, 6)
  assert.equal(missions.length, 12)
  assert.equal(new Set(missions.map((m) => m.id)).size, 12)
  for (const character of characters) {
    assert.equal(getMissionsFor(character.id).length, 2)
  }
  for (const mission of missions) {
    assert.equal(mission.decisions.length, 3)
    assert.equal(new Set(mission.decisions.map((d) => d.id)).size, 3)
    for (const decision of mission.decisions) {
      assert.ok(
        decision.title &&
          decision.description &&
          decision.consequence &&
          decision.news.headline &&
          decision.news.description &&
          decision.education,
      )
      assert.equal(Object.keys(decision.changes).length, 5)
    }
  }
})

test('all 108 ordered decision paths terminate and preserve valid bounded stats', () => {
  let paths = 0,
    failed = 0
  const profiles = new Set()
  for (const character of characters) {
    const [a, b] = getMissionsFor(character.id)
    for (const [first, second] of [
      [a, b],
      [b, a],
    ]) {
      for (const d1 of first.decisions)
        for (const d2 of second.decisions) {
          let game = newGame(character.id)!
          game = startMission(game, first.id)
          assert.equal(game.phase, 'mission')
          game = decide(game, d1.id)
          assert.equal(game.phase, 'consequence')
          assert.equal(game.history.length, 1)
          assert.equal(decide(game, d1.id), game)
          game = advanceReviewed(game)
          if (game.phase === 'map') {
            assert.equal(startMission(game, first.id), game)
            game = startMission(game, second.id)
            assert.equal(game.pending.length, 0)
            if (game.phase === 'mission') {
              game = decide(game, d2.id)
              assert.equal(game.history.length, 2)
              game = advanceReviewed(game)
            }
          }
          assert.equal(game.phase, 'results')
          assert.equal(game.pending.length, 0)
          assert.equal(continueGame(game), game)
          for (const key of statKeys) assert.ok(game.stats[key] >= 0 && game.stats[key] <= 100)
          const score = getScore(game.stats)
          assert.ok(score >= 0 && score <= 100)
          assert.equal(getProfile(game).title, getProfile(game).title)
          profiles.add(getProfile(game).title)
          if (game.failure) failed++
          paths++
        }
    }
  }
  assert.equal(paths, 108)
  assert.ok(failed > 0)
  assert.equal(profiles.size, 5)
})

test('delayed effects apply exactly once before the second mission or final score', () => {
  const game = newGame('chispas')!
  const first = decide(startMission(game, 'chispas-1'), 'renewable')
  assert.equal(first.pending.length, 1)
  const map = continueGame(first)
  assert.equal(map.pending.length, 1)
  const second = startMission(map, 'chispas-2')
  assert.deepEqual(second.stats, applyChanges(first.stats, first.pending[0].effect.changes))
  assert.ok(second.history[0].delayedApplied)
  assert.equal(second.pending.length, 0)
  assert.equal(startMission(second, 'chispas-2'), second)
  const last = decide(second, 'recycle')
  const result = continueGame(last)
  assert.deepEqual(result.stats, applyChanges(last.stats, last.pending[0].effect.changes))
  assert.ok(result.history[1].delayedApplied)
  assert.equal(result.pending.length, 0)
})

test('exclusivity, idempotency, invalid choices, limits and early endings', () => {
  let game = newGame('rump')!
  assert.equal(startMission(game, 'greta-1'), game)
  game = startMission(game, 'rump-1')
  assert.equal(decide(game, 'invalid'), game)
  assert.deepEqual(
    applyChanges(stats(99, 0, 50, 45, 2), stats(15, -2, -60, 100, -9)),
    stats(100, 0, 0, 100, 0),
  )
  assert.ok(getFailure(stats(0, 80, 54, 50, 50)))
  assert.ok(getFailure(stats(50, 80, 0, 50, 50)))
  game = { ...game, stats: { ...game.stats, legal: 1 } }
  game = decide(game, 'approve')
  assert.ok(game.failure)
  assert.equal(advanceReviewed(game).phase, 'results')
  assert.equal(getScore(stats(100, 0, 0, 0, 0)), 20)
  assert.equal(getScore(stats(0, 100, 100, 0, 0)), 50)
  assert.equal(getScore(stats(100, 100, 100, 100, 100)), 100)
})

test('store saves and rehydrates mission and consequence phases, resumes and resets', async () => {
  const storage = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  })
  const { useGameStore } = await import('../src/store/game.ts')
  const state = () => useGameStore.getState()
  state().begin('pachuli')
  state().openMission('pachuli-1')
  assert.equal(state().game?.phase, 'mission')
  state().navigate('menu')
  state().resume()
  assert.equal(state().screen, 'mission')
  state().choose('circular')
  const saved = JSON.parse(storage.get('ecocity-ai-v0.1')!).state.game as GameState
  assert.equal(saved.phase, 'consequence')
  assert.equal(saved.history.length, 1)
  // Simulate fresh in-memory state, then rehydrate the persisted snapshot.
  useGameStore.setState({ game: null, screen: 'menu' })
  storage.set('ecocity-ai-v0.1', JSON.stringify({ state: { game: saved }, version: 1 }))
  await useGameStore.persist.rehydrate()
  assert.deepEqual(state().game, saved)
  state().resume()
  assert.equal(state().screen, 'consequence')
  state().choose('circular')
  assert.equal(state().game?.history.length, 1)
  state().advance()
  state().reset()
  assert.equal(state().game, null)
  assert.equal(JSON.parse(storage.get('ecocity-ai-v0.1')!).state.game, null)
})
