import { IconSparkles, IconCheck, IconBook2 } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import type { GameState, NarrativeSource } from '../types/index'
import { useGameStore } from '../store/game'
import { getDirectorTask } from '../utils/director'
import type { DirectorKind } from '../utils/director-schema'
import { Button } from './ui'
import { NarrativeText } from './NarrativeText'

const activity = {
  mission: {
    title: 'El Director IA prepara la misión',
    lines: [
      'Consultando el contexto de Bahía Verde…',
      'Revisando los objetivos del personaje…',
      'Preparando el relato y las alternativas…',
    ],
  },
  consequence: {
    title: 'El Eco de Bahía prepara su edición',
    lines: [
      'Pepa Titular consulta los hechos…',
      'Redactando la noticia y sus consecuencias…',
      'Preparando la próxima edición…',
    ],
  },
  dialogue: {
    title: 'Se está preparando el diálogo',
    lines: [
      'Revisando los registros del expediente…',
      'Consultando el historial de decisiones…',
      'Preparando la declaración…',
    ],
  },
  summary: {
    title: 'El Director IA prepara el balance final',
    lines: [
      'Revisando tus decisiones…',
      'Consultando los indicadores y expedientes…',
      'Preparando tu historia en Bahía Verde…',
    ],
  },
  choice: {
    title: 'OpenAI está tomando una decisión',
    lines: [
      'Consultando la personalidad y los recursos…',
      'Valorando las tres alternativas…',
      'Preparando su justificación…',
    ],
  },
} satisfies Record<DirectorKind | 'choice', { title: string; lines: string[] }>

export function AiActivity({ kind }: { kind: keyof typeof activity }) {
  const { title, lines } = activity[kind]
  const [step, setStep] = useState(0)
  useEffect(() => {
    setStep(0)
    const timer = window.setInterval(() => setStep((value) => (value + 1) % lines.length), 2400)
    return () => window.clearInterval(timer)
  }, [kind, lines.length])

  return (
    <div className="ai-activity" role="status">
      <div className="ai-activity-icon" aria-hidden="true">
        <IconSparkles size={23} stroke={1.6} />
      </div>
      <div className="ai-activity-text">
        <strong>{title}</strong>
        <span className="ai-activity-line" key={kind + step}>
          {lines[step % lines.length]}
        </span>
        <div className="ai-signal" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}

export function DirectorStatus({ game, source }: { game: GameState; source?: NarrativeSource }) {
  const skip = useGameStore((state) => state.skipDirector)
  const task = getDirectorTask(game)
  if (!task && !source) return null
  return (
    <div className={`director-status ${task ? 'director-pending' : 'director-ready'}`}>
      {task ? (
        <>
          <AiActivity kind={task.kind} />
          <Button variant="ghost" onClick={skip}>
            Usar relato local
          </Button>
        </>
      ) : (
        <span className="director-ready-label" role="status">
          {source === 'ai' ? <IconCheck size={20} /> : <IconBook2 size={20} />}
          {source === 'ai' ? 'Relato generado por OpenAI' : 'Relato local de respaldo'}
        </span>
      )}
    </div>
  )
}

const npcData = {
  inspector: {
    name: 'Inspector Verdós',
    role: 'Inspección ambiental',
    image: '/assets/characters/verdos.webp',
  },
  commissioner: {
    name: 'Comisaria Tramuntana',
    role: 'Investigación grave',
    image: '/assets/characters/tramuntana.webp',
  },
  journalist: { name: 'Pepa Titular', role: 'El Eco de Bahía', image: '/assets/characters/pepa.webp' },
}

export function NpcDialogue({
  npc,
  children,
  animate = false,
  pending = false,
}: {
  npc: keyof typeof npcData
  children: string
  animate?: boolean
  pending?: boolean
}) {
  const actor = npcData[npc]
  return (
    <article className={`npc-dialogue panel ${pending ? 'npc-pending' : ''}`}>
      <img src={actor.image} alt={'Retrato de ' + actor.name} />
      <div>
        <span className="eyebrow">{actor.role}</span>
        <h3>{actor.name}</h3>
        <p>
          <NarrativeText text={children} animate={animate} />
        </p>
        {pending && (
          <span className="npc-writing" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
    </article>
  )
}
