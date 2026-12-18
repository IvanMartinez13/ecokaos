import {
  IconAlertTriangle,
  IconFileDescription,
  IconClipboardCheck,
  IconScale,
  IconShieldCheck,
} from '@tabler/icons-react'
import { motion } from 'motion/react'
import { GameHeader, Button, Changes } from '../components/ui'
import { DirectorStatus, NpcDialogue } from '../components/Director'
import { useNarrativeArrival } from '../components/NarrativeText'
import { useGameStore } from '../store/game'
import { correctionCost, getCase, severityLabels, statusLabels } from '../utils/ecoheat'
import { getDirectorTask, localDialogue } from '../utils/director'
import { getGameMission } from '../data/expanded'
import type { GameState } from '../types/index'

export function InvestigationScreen({ game }: { game: GameState }) {
  const item = getCase(game)!
  const mission = getGameMission(game, item.missionId)!
  const decision = mission.decisions.find((d) => d.id === item.decisionId)!
  const { resolve, advance } = useGameStore()
  const pending = !!getDirectorTask(game)
  const open = item.status === 'suspected'
  const detained = item.status === 'detained'
  const npc = item.severity === 'grave' ? 'commissioner' : 'inspector'
  const reveal = useNarrativeArrival(open ? item.openingSource : item.resolutionSource)
  return (
    <main className="game-screen">
      <GameHeader game={game} />
      <div className="screen-inner investigation-inner">
        <motion.section
          className={`investigation-banner ${detained ? 'detention-banner' : ''}`}
          initial={{ opacity: 0.8, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="investigation-banner-copy">
            <div className="eyebrow">
              <IconAlertTriangle size={18} /> {item.id} · GRAVEDAD {severityLabels[item.severity]}
            </div>
            <h1>
              {detained ? 'Intervención confirmada' : open ? 'Investigación abierta' : 'Expediente resuelto'}
            </h1>
            <p>
              {detained
                ? 'La autoridad ficticia de Bahía Verde interviene. Tu mandato termina con la resolución registrada.'
                : item.allegation}
            </p>
          </div>
        </motion.section>
        <DirectorStatus game={game} source={open ? item.openingSource : item.resolutionSource} />
        <div className="investigation-layout">
          <div className="investigation-main">
            <NpcDialogue npc={npc} animate={reveal} pending={pending}>
              {open
                ? (item.openingDialogue ?? localDialogue(game, 'opening'))
                : (item.resolutionDialogue ?? localDialogue(game, 'resolution'))}
            </NpcDialogue>
            <section className="panel case-panel">
              <div>
                <div className="eyebrow">
                  <span /> ORIGEN DEL EXPEDIENTE
                </div>
                <h2>{decision.title}</h2>
                <small>{mission.title}</small>
              </div>
              <p>{decision.description}</p>
              <div className="case-status-row">
                <span className={item.confirmed ? 'case-confirmed' : 'case-suspected'}>
                  {statusLabels[item.status]}
                </span>
                <span>{item.priorConfirmed} infracción(es) previa(s) confirmada(s)</span>
              </div>
              {!open && (
                <p>
                  {item.confirmed
                    ? 'Infracción confirmada mediante evidencias verificadas.'
                    : 'No se ha confirmado una infracción.'}
                </p>
              )}
              <h2>Registros de evidencia</h2>
              {item.evidence.map((evidence) => (
                <div className="evidence-row" key={evidence.id}>
                  <IconFileDescription size={22} />
                  <div>
                    <strong>{evidence.description}</strong>
                    <small>
                      {evidence.id} ·{' '}
                      {evidence.kind === 'verificada'
                        ? 'Evidencia verificada'
                        : 'Indicio pendiente de verificación'}
                    </small>
                  </div>
                </div>
              ))}
            </section>
          </div>
          <aside className="panel case-panel response-panel">
            {open ? (
              <>
                <h2>Responde al requerimiento</h2>
                <p>
                  La revisión comprobará los registros disponibles. Las medidas correctoras requieren
                  financiación y se aplican al resolver el expediente.
                </p>
                <Button variant="secondary" disabled={pending} onClick={() => resolve('documents')}>
                  <IconFileDescription size={21} /> Aportar documentación
                </Button>
                <Button
                  disabled={pending || game.stats.economy < correctionCost(item)}
                  onClick={() => resolve('correct')}
                >
                  <IconClipboardCheck size={21} /> Ejecutar corrección (−{correctionCost(item)} economía)
                </Button>
                <Button variant="secondary" disabled={pending} onClick={() => resolve('sanction')}>
                  <IconScale size={21} /> Asumir la sanción si procede
                </Button>
                {game.stats.economy < correctionCost(item) && (
                  <small>Economía insuficiente para ejecutar la corrección.</small>
                )}
                <small>
                  El motor verifica si existe una infracción y decide la resolución según la gravedad, las
                  evidencias y la reincidencia.
                </small>
              </>
            ) : (
              <>
                <IconShieldCheck size={36} />
                <h2>{detained ? 'Fin de partida' : 'Resolución registrada'}</h2>
                <p>{item.resolution}</p>
                {item.changes && <Changes changes={item.changes} />}
                <Button arrow disabled={pending} onClick={advance}>
                  {detained ? 'Ver fin de partida e historial' : 'Continuar'}
                </Button>
              </>
            )}
          </aside>
        </div>
      </div>
    </main>
  )
}
