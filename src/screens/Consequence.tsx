import { IconArticle, IconBulb, IconClockHour4, IconInfoCircle, IconAlertTriangle } from '@tabler/icons-react'
import { motion } from 'motion/react'
import { GameHeader, Stats, PageTitle, Changes, Button, statInfo } from '../components/ui'
import { useGameStore } from '../store/game'
import { getGameMission, missionTarget } from '../data/expanded'
import { getCase } from '../utils/ecoheat'
import { getDirectorTask } from '../utils/director'
import { DirectorStatus, NpcDialogue } from '../components/Director'
import { NarrativeText, useNarrativeArrival } from '../components/NarrativeText'
import type { GameState } from '../types/index'

export function ConsequenceScreen({ game }: { game: GameState }) {
  const entry = game.history.at(-1)!
  const mission = getGameMission(game, entry.missionId)!
  const decision = mission.decisions.find((item) => item.id === entry.decisionId)!
  const advance = useGameStore((state) => state.advance)
  const final = !!game.failure || game.history.length >= missionTarget(game)
  const investigation = getCase(game)
  const pending = !!getDirectorTask(game)
  const reveal = useNarrativeArrival(entry.narrativeSource)
  return (
    <main className="game-screen">
      <GameHeader game={game} />
      <div className="screen-inner consequence-inner">
        <PageTitle eyebrow="DECISIÓN REGISTRADA" title={decision.title} description={mission.title} />
        <DirectorStatus game={game} source={entry.narrativeSource} />
        {investigation && (
          <motion.div
            className="investigation-alert"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            role="status"
          >
            <IconAlertTriangle size={25} />
            <div>
              <strong>EcoHeat · Se abre {investigation.id}</strong>
              <p>{investigation.allegation}. Se han registrado indicios que deben revisarse.</p>
            </div>
          </motion.div>
        )}
        <div className="outcome-layout">
          <div className="outcome-main">
            <motion.article
              className="newspaper"
              initial={{ opacity: 0.76, rotate: -0.8, y: 8 }}
              animate={{ opacity: 1, rotate: 0, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <div className="news-top">
                <span>BAHÍA VERDE</span>
                <span>EDICIÓN ESPECIAL · SIMULACIÓN</span>
              </div>
              <div className="news-logo">El Eco de Bahía</div>
              <div className="news-rule" />
              <div className="news-meta">
                <span>
                  <IconArticle size={18} /> ÚLTIMA HORA
                </span>
                <span className={`impact-badge ${entry.news.impact === 'Crítico' ? 'critical' : ''}`}>
                  Impacto {entry.news.impact.toLowerCase()}
                </span>
              </div>
              <h2>
                <NarrativeText text={entry.news.headline} animate={reveal} />
              </h2>
              {entry.news.subtitle && (
                <h3 className="news-subtitle">
                  <NarrativeText text={entry.news.subtitle} animate={reveal} />
                </h3>
              )}
              {entry.news.mentioned && (
                <span className="news-byline">Pepa Titular · {entry.news.mentioned}</span>
              )}
              <p>
                <NarrativeText text={entry.news.description} animate={reveal} />
              </p>
              {entry.news.facts && (
                <div className="news-facts">
                  <strong>Hechos registrados</strong>
                  <ul>
                    {entry.news.facts.map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="news-affected">
                <strong>Indicadores afectados</strong>
                <div>
                  {entry.news.affected.map((key) => (
                    <span key={key}>{statInfo[key].label}</span>
                  ))}
                </div>
              </div>
            </motion.article>
            {(pending || entry.journalistDialogue) && (
              <NpcDialogue npc="journalist" animate={reveal} pending={pending}>
                {entry.journalistDialogue ??
                  'Estoy preparando la próxima edición. Enseguida os cuento qué ha ocurrido en Bahía Verde.'}
              </NpcDialogue>
            )}
            <article className="education panel">
              <IconArticle size={26} />
              <div>
                <h2>Consecuencia</h2>
                <p>
                  <NarrativeText text={entry.narrative ?? decision.consequence} animate={reveal} />
                </p>
              </div>
            </article>
            {entry.event && (
              <article className="education panel event-card">
                <IconAlertTriangle size={26} />
                <div>
                  <h2>
                    <NarrativeText text={'Evento inesperado · ' + entry.event.title} animate={reveal} />
                  </h2>
                  <p>
                    <NarrativeText text={entry.event.description} animate={reveal} />
                  </p>
                  <Changes changes={entry.event.changes} />
                </div>
              </article>
            )}
            <article className="education panel">
              <IconBulb size={26} />
              <div>
                <h2>¿Qué hemos aprendido?</h2>
                <p>
                  <NarrativeText text={entry.education ?? decision.education} animate={reveal} />
                </p>
              </div>
            </article>
            {entry.aiReason && (
              <article className="education panel">
                <IconBulb size={26} />
                <div>
                  <h2>Decisión de OpenAI</h2>
                  <p>
                    <NarrativeText text={entry.aiReason} animate />
                  </p>
                </div>
              </article>
            )}
          </div>
          <aside className="outcome-aside panel">
            <div className="eyebrow">
              <span /> IMPACTO DE TU DECISIÓN
            </div>
            <h2>Indicadores actualizados</h2>
            <Stats values={entry.after} changes={entry.appliedChanges} from={entry.before} />
            {decision.delayed && (
              <div className="pending-note">
                <IconClockHour4 size={21} />
                <div>
                  <strong>Consecuencia pendiente</strong>
                  <p>{decision.delayed.description}</p>
                  <Changes changes={decision.delayed.changes} />
                </div>
              </div>
            )}
            {game.failure && (
              <article className="warning-note">
                <IconAlertTriangle size={23} />
                <p>{game.failure}</p>
              </article>
            )}
            <p className="outcome-note">
              <IconInfoCircle size={17} />{' '}
              {final
                ? 'Los efectos pendientes se aplicarán antes del resultado final.'
                : 'La partida se guarda automáticamente.'}
            </p>
            <Button className="w-full" arrow disabled={pending} onClick={advance}>
              {investigation ? 'Atender investigación' : final ? 'Ver resultados finales' : 'Continuar'}
            </Button>
          </aside>
        </div>
      </div>
    </main>
  )
}
