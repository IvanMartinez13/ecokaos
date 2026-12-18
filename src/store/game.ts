import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { CaseResponse, GameMode, GameState, Screen } from '../types/index.ts'
import {
  continueGame,
  decide,
  newGame,
  resolveInvestigation,
  restoreGame,
  startMission,
} from '../utils/engine.ts'
import { applyDirector, getDirectorTask, requestDirector } from '../utils/director.ts'

interface GameStore {
  game: GameState | null
  screen: Screen
  navigate: (screen: 'menu' | 'help' | 'characters') => void
  resume: () => void
  begin: (characterId: string, mode?: GameMode) => void
  openMission: (missionId: string) => void
  choose: (decisionId: string, aiReason?: string) => void
  resolve: (response: CaseResponse) => void
  advance: () => void
  enrich: () => Promise<void>
  skipDirector: () => void
  reset: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      let request: AbortController | null = null
      function cancel() {
        request?.abort()
        request = null
      }
      function transition(game: GameState) {
        cancel()
        set({ game, screen: game.phase })
      }
      return {
        game: null,
        screen: 'menu',
        navigate: (screen) => {
          cancel()
          set({ screen })
        },
        resume: () => set((state) => (state.game ? { screen: state.game.phase } : {})),
        begin: (characterId, mode) => {
          const game = newGame(characterId, mode)
          if (game) transition(game)
        },
        openMission: (missionId) => {
          const { game, screen } = get()
          if (!game || screen !== 'map') return
          const next = startMission(game, missionId)
          if (next !== game) transition(next)
        },
        choose: (decisionId, aiReason) => {
          const { game, screen } = get()
          if (!game || screen !== 'mission') return
          const task = getDirectorTask(game)
          const ready = task ? applyDirector(game, task, null) : game
          const next = decide(ready, decisionId, aiReason)
          if (next !== ready) transition(next)
        },
        resolve: (response) => {
          const { game, screen } = get()
          if (!game || screen !== 'investigation') return
          const task = getDirectorTask(game)
          const ready = task ? applyDirector(game, task, null) : game
          const next = resolveInvestigation(ready, response)
          if (next !== ready) transition(next)
        },
        advance: () => {
          const { game, screen } = get()
          if (!game || screen !== game.phase) return
          const task = getDirectorTask(game)
          const ready = task ? applyDirector(game, task, null) : game
          const next = continueGame(ready)
          if (next !== ready) transition(next)
        },
        enrich: async () => {
          const { game, screen } = get()
          if (!game || screen !== game.phase || request) return
          const task = getDirectorTask(game)
          if (!task) return
          const controller = new AbortController()
          request = controller
          let result: unknown = null
          try {
            result = await requestDirector(
              game,
              task,
              AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]),
            )
          } catch {
            // The local director is always available, including offline play.
          }
          if (request !== controller) return
          request = null
          if (get().game === game && get().screen === screen) {
            set({ game: applyDirector(game, task, result) })
          }
        },
        skipDirector: () => {
          const { game } = get()
          const task = game && getDirectorTask(game)
          cancel()
          if (game && task) set({ game: applyDirector(game, task, null) })
        },
        reset: () => {
          cancel()
          set({ game: null, screen: 'menu' })
        },
      }
    },
    {
      name: 'ecocity-ai-v0.1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ game: state.game }),
      version: 2,
      migrate: (persisted) => {
        const old = persisted as { game?: GameState | null }
        return { game: old.game ? restoreGame(old.game) : null }
      },
      merge: (persisted, current) => {
        const saved = persisted as { game?: GameState | null } | undefined
        return { ...current, game: saved?.game ? restoreGame(saved.game) : null }
      },
    },
  ),
)
