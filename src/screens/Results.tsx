import {
  IconTrophy,
  IconAlertTriangle,
  IconHistory,
  IconClockHour4,
  IconPlayerPlay,
} from '@tabler/icons-react'
import { motion } from 'motion/react'
import { getCharacter } from '../data/characters'
import { getGameMission } from '../data/expanded'
import { DirectorStatus } from '../components/Director'
import { NarrativeText, useNarrativeArrival } from '../components/NarrativeText'
import { localSummary } from '../utils/director'
import { statusLabels } from '../utils/ecoheat'
import { getProfile, getScore, difference } from '../utils/engine'
import { useGameStore } from '../store/game'
import type { GameState } from '../types/index'
import { GameHeader, PageTitle, Portrait, Stats, Changes, Button } from '../components/ui'

export function Results({ game }: { game: GameState }) {
  const character = getCharacter(game.characterId)!
  const profile = getProfile(game)
  const score = getScore(game.stats)
  const navigate = useGameStore((state) => state.navigate)
  const detained = game.investigations.some((item) => item.status === 'detained')
  const reveal = useNarrativeArrival(game.summarySource)
  return (
    <main className="game-screen">
      <GameHeader game={game} />
      <div className="screen-inner results-inner">
        <PageTitle
          eyebrow={
            detained ? 'DETENCIÓN CONFIRMADA' : game.failure ? 'FINAL ANTICIPADO' : 'FIN DE LA PARTIDA'
          }
          title={detained ? 'FIN DE PARTIDA' : 'El futuro que has elegido'}
          description={
            game.failure
              ? 'Tu historia en Bahía Verde ha llegado a su fin.'
              : 'Tus decisiones ya forman parte de la historia de Bahía Verde.'
          }
        />
        {game.failure && (
          <div className="warning-note">
            <IconAlertTriangle size={26} />
            <p>{game.failure}</p>
          </div>
        )}
        <DirectorStatus game={game} source={game.summarySource} />
        <section className="panel final-summary">
          <h2>Resumen del Director IA</h2>
          <p>
            <NarrativeText text={game.summary ?? localSummary(game)} animate={reveal} />
          </p>
        </section>
        <div className="results-grid">
          <section className="result-hero panel">
            <Portrait character={character} />
            <div className="result-hero-shade" />
            <div className="result-hero-content">
              <span className="eyebrow">
                <span /> TU LEGADO
              </span>
              <h2>{character.name}</h2>
              <p>{character.role}</p>
              <div className="profile-label">
                <IconTrophy size={22} />
                {profile.title}
              </div>
              <p>{profile.description}</p>
            </div>
          </section>
          <section className="result-score panel">
            <span className="eyebrow">
              <span /> PUNTUACIÓN GLOBAL
            </span>
            <motion.div
              className="score-gauge"
              initial={{ scale: 0.9, opacity: 0.75 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <div
                className="score-ring"
                style={{ background: `conic-gradient(var(--lime) ${score}%, #283c37 0)` }}
              />
              <div className="score-number">
                {score}
                <span>/100</span>
              </div>
            </motion.div>
            <p>
              El legado que dejas a Bahía Verde se mide en economía, ambiente, legalidad, reputación y
              bienestar.
            </p>
          </section>
          <section className="final-stats panel">
            <h2>Balance final</h2>
            <Stats values={game.stats} changes={difference(game.stats, character.initialStats)} />
          </section>
          <section className="history panel">
            <div className="history-heading">
              <IconHistory size={25} />
              <h2>Historial de decisiones</h2>
            </div>
            {game.history.map((entry, i) => {
              const mission = getGameMission(game, entry.missionId)!
              const decision = mission.decisions.find((d) => d.id === entry.decisionId)!
              return (
                <article key={entry.missionId} className="history-entry">
                  <div className="history-num">{i + 1}</div>
                  <div>
                    <span className="log-zone">{mission.title}</span>
                    <h3>{decision.title}</h3>
                    <p>{entry.narrative ?? decision.consequence}</p>
                    <details className="history-news">
                      <summary>El Eco de Bahía · {entry.news.headline}</summary>
                      <p>{entry.news.description}</p>
                    </details>
                    {entry.event && (
                      <div className="history-delayed">
                        <div>
                          <strong>Evento inesperado · {entry.event.title}</strong>
                          <p>{entry.event.description}</p>
                          <Changes changes={entry.event.changes} />
                        </div>
                      </div>
                    )}
                    {game.investigations
                      .filter((item) => item.missionId === entry.missionId)
                      .map((item) => (
                        <article className="history-case" key={item.id}>
                          <strong>
                            {item.id} · {statusLabels[item.status]}
                          </strong>
                          <p>{item.allegation}</p>
                          <p>{item.resolution}</p>
                          <ul>
                            {item.evidence.map((evidence) => (
                              <li key={evidence.id}>
                                {evidence.description} · {evidence.kind}
                              </li>
                            ))}
                          </ul>
                          {item.changes && <Changes changes={item.changes} />}
                        </article>
                      ))}
                    <Changes changes={entry.appliedChanges} />
                    {entry.delayedApplied && (
                      <div className="history-delayed">
                        <IconClockHour4 size={17} />
                        <div>
                          <strong>Efecto diferido aplicado</strong>
                          <p>{entry.delayedApplied.description}</p>
                          <Changes changes={entry.delayedApplied.changes} />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </section>
        </div>
        <div className="results-actions">
          <Button arrow onClick={() => navigate('characters')}>
            <IconPlayerPlay size={20} /> Nueva partida
          </Button>
          <Button variant="secondary" onClick={() => navigate('menu')}>
            Menú principal
          </Button>
        </div>
      </div>
    </main>
  )
}
