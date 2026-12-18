import { getCharacter, stats } from './characters.ts'
import { getMission, getMissionsFor } from './missions.ts'
import type { Decision, GameState, Mission, ZoneId } from '../types/index.ts'

const topics: Record<string, { zone: ZoneId; subject: string; resource: string }> = {
  rump: {
    zone: 'political',
    subject: 'contratos públicos de recuperación',
    resource: 'presupuesto nacional',
  },
  rancio: {
    zone: 'residential',
    subject: 'la gestión de residuos y obras de la comunidad',
    resource: 'fondo vecinal',
  },
  chispas: {
    zone: 'technology',
    subject: 'instalaciones tecnológicas y baterías',
    resource: 'capital de la empresa',
  },
  pachuli: {
    zone: 'industrial',
    subject: 'la cadena de suministro textil y sus vertidos',
    resource: 'tesorería industrial',
  },
  greta: {
    zone: 'nature',
    subject: 'proyectos de restauración y campañas ambientales',
    resource: 'fondo de la campaña',
  },
  garrapatera: {
    zone: 'political',
    subject: 'obras públicas y reservas hídricas',
    resource: 'presupuesto regional',
  },
}

function option(
  id: string,
  title: string,
  description: string,
  changes: Decision['changes'],
  consequence: string,
): Decision {
  return {
    id,
    title,
    description,
    changes,
    consequence,
    education:
      'La trazabilidad, las autorizaciones y las medidas preventivas permiten reducir riesgos y demostrar el cumplimiento de los compromisos.',
    news: { headline: 'Bahía Verde pasa cuentas', description: consequence, impact: 'Alto', affected: [] },
  }
}

export function additionalMissions(characterId: string): Mission[] {
  const character = getCharacter(characterId)
  const topic = topics[characterId]
  if (!character || !topic) return []
  return [
    {
      id: characterId + '-3',
      characterId,
      zone: topic.zone,
      title: 'La auditoría que nadie pidió',
      context:
        character.name +
        ' debe decidir cómo abordar una revisión de ' +
        topic.subject +
        '. Se detectan carencias documentales y hay presión por mantener el calendario.',
      decisions: [
        option(
          'audit',
          'Abrir los libros',
          'Aporta registros completos y financia una auditoría independiente.',
          stats(-9, 8, 14, 5, 6),
          'La auditoría permite subsanar deficiencias y aporta transparencia.',
        ),
        option(
          'shortcut',
          'Continuar sin autorización',
          'Ordena continuar la actividad pese a un requerimiento ficticio de suspensión documentado.',
          stats(15, -16, -14, 6, -7),
          'El registro de actividad confirma que se incumplió el requerimiento de suspensión.',
        ),
        option(
          'pause',
          'Pausa y revisión',
          'Suspende temporalmente la actividad y revisa los procedimientos.',
          stats(-5, 12, 8, -4, 3),
          'La pausa permite revisar los riesgos, aunque retrasa los compromisos.',
        ),
      ],
    },
    {
      id: characterId + '-4',
      characterId,
      zone: topic.zone,
      title: 'Último aviso de Bahía Verde',
      context:
        'Una incidencia ambiental afecta a ' +
        topic.subject +
        '. ' +
        character.name +
        ' dispone de una partida del ' +
        topic.resource +
        ' y debe decidir ante un plazo de reparación.',
      decisions: [
        option(
          'repair',
          'Reparación verificada',
          'Financia la reparación, acredita los gastos y encarga una comprobación independiente.',
          stats(-14, 20, 15, 8, 10),
          'Los técnicos verifican que las medidas de restauración se han ejecutado.',
        ),
        option(
          'violate',
          'Desoír la suspensión',
          'Mantén una actividad con daño ambiental documentado y prohibición ficticia vigente.',
          stats(20, -24, -16, 4, -10),
          'Los informes de inspección y las actas de actividad confirman el incumplimiento grave.',
        ),
        option(
          'mediate',
          'Acuerdo de transición',
          'Detén las operaciones afectadas y pacta un plan escalonado de reparación.',
          stats(-6, 12, 8, 3, 8),
          'La actividad se adapta a un calendario de reparación supervisado.',
        ),
      ],
    },
  ]
}

export function missionTemplate(characterId: string, id: string): Mission | undefined {
  const base = getMission(id)
  return base?.characterId === characterId ? base : additionalMissions(characterId).find((m) => m.id === id)
}

export function getGameMissions(game: GameState): Mission[] {
  const base = getMissionsFor(game.characterId)
  const available =
    game.mode === 'expanded' &&
    game.history.filter((entry) => base.some((m) => m.id === entry.missionId)).length === base.length
      ? [...base, ...additionalMissions(game.characterId)]
      : base
  // The final mission unlocks after the audit, giving the director a chronological history.
  const unlocked = available.filter(
    (m) => !m.id.endsWith('-4') || game.history.some((entry) => entry.missionId === game.characterId + '-3'),
  )
  return unlocked.map((m) => game.missionVariants.find((variant) => variant.id === m.id) ?? m)
}

export function getGameMission(game: GameState, id: string): Mission | undefined {
  return game.missionVariants.find((m) => m.id === id) ?? missionTemplate(game.characterId, id)
}

export const missionTarget = (game: GameState) => (game.mode === 'expanded' ? 4 : 2)
