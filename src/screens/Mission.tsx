import {
  IconAlertCircle,
  IconArrowRight,
  IconClockHour4,
  IconMapPin,
  IconTargetArrow,
  IconSparkles,
} from '@tabler/icons-react'
import { motion } from 'motion/react'
import { useRef, useState, useEffect } from 'react'
import { getGameMission, missionTarget } from '../data/expanded'
import { AiActivity, DirectorStatus } from '../components/Director'
import { NarrativeText, useNarrativeArrival } from '../components/NarrativeText'
import { getDirectorTask } from '../utils/director'
import { getZone } from '../data/zones'
import { scenePath } from '../assets/paths'
import { GameHeader, Changes, Button } from '../components/ui'
import { useGameStore } from '../store/game'
import type { GameState } from '../types/index'

export function MissionScreen({ game }: { game: GameState }) {
  const mission = getGameMission(game, game.activeMissionId!)!
  const directorPending = !!getDirectorTask(game)
  const reveal = useNarrativeArrival(game.missionSources[mission.id])
  const zone = getZone(mission.zone)
  const choose = useGameStore((state) => state.choose)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function askAi() {
    if (request.current || directorPending) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/ai/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]),
        body: JSON.stringify({
          characterId: game.characterId,
          missionId: mission.id,
          stats: game.stats,
          history: game.history.map(({ missionId, decisionId }) => ({ missionId, decisionId })),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo consultar a la IA.')
      if (
        !mission.decisions.some((option) => option.id === result.decisionId) ||
        typeof result.reason !== 'string'
      ) {
        throw new Error('La respuesta de la IA no es válida.')
      }
      if (!controller.signal.aborted && useGameStore.getState().game === game)
        choose(result.decisionId, result.reason)
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : 'No se pudo consultar a la IA.')
    } finally {
      request.current = null
      if (!controller.signal.aborted) setLoading(false)
    }
  }
  const last = game.history.at(-1)?.delayedApplied
  const scene = mission.id === 'rump-2' || mission.id === 'garrapatera-2' ? 5 : zone.scene
  return (
    <main className="game-screen">
      <GameHeader game={game} />
      <div className="screen-inner mission-inner">
        <section
          className="mission-brief"
          style={{
            backgroundImage: `linear-gradient(90deg,rgba(8,18,18,.96),rgba(8,18,18,.48) 65%,rgba(8,18,18,.11)),url(${scenePath(scene)})`,
          }}
        >
          <div className="mission-brief-copy">
            <div className="eyebrow">
              <span /> MISIÓN {game.history.length + 1} DE {missionTarget(game)}
            </div>
            <div className="mission-zone">
              <IconMapPin size={17} />
              {zone.name}
            </div>
            <h1>
              <NarrativeText text={mission.title} animate={reveal} />
            </h1>
            <p>
              <NarrativeText text={mission.context} animate={reveal} />
            </p>
          </div>
        </section>
        <DirectorStatus game={game} source={game.missionSources[mission.id]} />
        {last && (
          <div className="delayed-alert" role="status">
            <IconClockHour4 size={24} />
            <div>
              <strong>Consecuencia de tu decisión anterior</strong>
              <p>{last.description}</p>
            </div>
            <Changes changes={last.changes} />
          </div>
        )}
        <div className="decision-heading">
          <IconTargetArrow size={25} />
          <div>
            <h2>¿Qué vas a hacer?</h2>
            <p>Elige una alternativa. Tu decisión será definitiva.</p>
          </div>
        </div>
        <div className="ai-decision-panel panel">
          {loading ? (
            <AiActivity kind="choice" />
          ) : (
            <div>
              <strong>
                <IconSparkles size={20} /> Decisión con OpenAI
              </strong>
              <p>La IA elegirá por tu personaje según su personalidad, los indicadores y el historial.</p>
            </div>
          )}
          <Button onClick={askAi} disabled={loading || directorPending}>
            {loading ? 'La IA está decidiendo…' : 'Dejar decidir a la IA'}
          </Button>
        </div>
        {error && (
          <p className="ai-error" role="alert">
            {error}
          </p>
        )}
        <div className="decision-grid">
          {mission.decisions.map((decision, index) => (
            <motion.article
              className="decision-card panel"
              key={decision.id}
              initial={{ opacity: 0.72, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
            >
              <div className="decision-number">
                <span>OPCIÓN</span>
                <strong>{String.fromCharCode(65 + index)}</strong>
              </div>
              <h3>
                <NarrativeText text={decision.title} animate={reveal} />
              </h3>
              {decision.narrative && (
                <p className="option-narrative">
                  <NarrativeText text={decision.narrative} animate={reveal} />
                </p>
              )}
              <p>{decision.description}</p>
              <div className="decision-effects">
                <span>IMPACTO PREVISTO</span>
                <Changes changes={decision.changes} />
              </div>
              {decision.delayed && (
                <div className="decision-delayed">
                  <IconClockHour4 size={15} /> Efecto diferido
                </div>
              )}
              <Button
                variant="secondary"
                className="choose-button"
                disabled={loading || directorPending}
                onClick={() => choose(decision.id)}
              >
                Tomar decisión <IconArrowRight size={19} />
              </Button>
            </motion.article>
          ))}
        </div>
        <p className="mission-notice">
          <IconAlertCircle size={16} /> Los cambios son estimaciones ficticias del juego. A los indicadores se
          les aplica un límite de 0 a 100.
        </p>
      </div>
    </main>
  )
}
