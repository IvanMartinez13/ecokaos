import type { CaseResponse, Decision, GameState, Investigation, Mission, Severity } from '../types/index.ts'
import { stats } from '../data/characters.ts'

export const heatLabels = [
  'Sin sospechas',
  'Alerta administrativa',
  'Investigación ambiental',
  'Expediente sancionador',
  'Investigación grave',
  'Posible detención',
]

interface Rule {
  severity: Severity
  allegation: string
  evidence: string[]
  verified: boolean
}

// These factual rules belong to the simulation. The narrative model cannot change them.
const rules: Record<string, Rule> = {
  'rump-1:approve': {
    severity: 'moderate',
    allegation: 'Obras sin garantías ambientales suficientes',
    evidence: ['Acta de inicio de excavaciones', 'Evaluación ambiental incompleta'],
    verified: true,
  },
  'rancio-1:ignore': {
    severity: 'minor',
    allegation: 'Quejas por separación de residuos',
    evidence: ['Avisos vecinales por olores y residuos mezclados'],
    verified: false,
  },
  'rancio-2:postpone': {
    severity: 'minor',
    allegation: 'Revisión de mantenimiento pendiente',
    evidence: ['Informe de mantenimiento con avería pendiente'],
    verified: false,
  },
  'chispas-1:original': {
    severity: 'moderate',
    allegation: 'Revisión del consumo y condiciones de suministro',
    evidence: [
      'Registro de demanda eléctrica',
      'Acta de condiciones de suministro incumplidas en la simulación',
    ],
    verified: true,
  },
  'chispas-2:maximize': {
    severity: 'grave',
    allegation: 'Vertidos industriales documentados',
    evidence: ['Acta de inspección de la planta', 'Registro de muestras de vertidos'],
    verified: true,
  },
  'pachuli-1:irregular': {
    severity: 'grave',
    allegation: 'Gestión irregular de residuos textiles',
    evidence: ['Restos textiles identificados en el arroyo', 'Registro de retirada sin trazabilidad'],
    verified: true,
  },
  'pachuli-2:keep': {
    severity: 'moderate',
    allegation: 'Alegaciones ambientales sin respaldo',
    evidence: ['Etiquetas de la campaña comercial', 'Informe de ausencia de evidencias de las alegaciones'],
    verified: true,
  },
  'garrapatera-1:build': {
    severity: 'moderate',
    allegation: 'Revisión de la pérdida de corredores verdes',
    evidence: ['Acta de obras en la zona de vegetación'],
    verified: false,
  },
  'garrapatera-2:delay': {
    severity: 'moderate',
    allegation: 'Omisión de medidas hídricas exigidas en la simulación',
    evidence: ['Registro de reservas críticas', 'Requerimiento de actuación sin ejecutar'],
    verified: true,
  },
}

export const getCase = (game: GameState) =>
  game.investigations.find((item) => item.missionId === game.activeMissionId)
export const severityLabels: Record<Severity, string> = {
  minor: 'Leve',
  moderate: 'Moderada',
  grave: 'Grave',
}
export const statusLabels = {
  suspected: 'En investigación · indicios',
  dismissed: 'Archivado · sin confirmación',
  corrected: 'Cerrado · medidas correctoras',
  sanctioned: 'Cerrado · sanción',
  detained: 'Intervención confirmada',
}

export function calculateHeat(cases: Investigation[]): number {
  return cases.reduce((level, item) => {
    if (item.status === 'detained') return 5
    if (item.status === 'suspected') {
      const graveInvestigation =
        item.severity === 'grave' && item.evidence.filter((record) => record.verifiable).length >= 2
      return Math.max(level, graveInvestigation ? 4 : item.severity === 'minor' ? 1 : 2)
    }
    if (item.status === 'sanctioned')
      return Math.max(level, item.severity === 'grave' || item.priorConfirmed > 0 ? 4 : 3)
    if (item.status === 'corrected' && item.confirmed)
      return Math.max(level, item.severity === 'grave' ? 2 : 1)
    return level
  }, 0)
}

export function openInvestigation(
  game: GameState,
  mission: Mission,
  decision: Decision,
): Investigation | undefined {
  const rule =
    rules[mission.id + ':' + decision.id] ??
    (mission.id.endsWith('-3') && decision.id === 'shortcut'
      ? {
          severity: 'moderate' as const,
          allegation: 'Incumplimiento de requerimiento',
          evidence: ['Requerimiento de suspensión', 'Registro posterior de actividad'],
          verified: true,
        }
      : mission.id.endsWith('-4') && decision.id === 'violate'
        ? {
            severity: 'grave' as const,
            allegation: 'Daño ambiental con suspensión vigente',
            evidence: ['Informe técnico de daño', 'Acta de actividad durante la suspensión'],
            verified: true,
          }
        : undefined)
  if (!rule) return
  return {
    id: 'EXP-' + (game.investigations.length + 1),
    missionId: mission.id,
    decisionId: decision.id,
    allegation: rule.allegation,
    severity: rule.severity,
    status: 'suspected',
    confirmed: false,
    priorConfirmed: game.investigations.filter((item) => item.confirmed).length,
    evidence: rule.evidence.map((description, i) => ({
      id: mission.id + '-E' + (i + 1),
      description: (rule.verified ? 'Registro a verificar: ' : 'Indicio: ') + description,
      kind: 'indicio',
      verifiable: rule.verified,
    })),
  }
}

export const correctionCost = (item: Investigation) => (item.severity === 'grave' ? 10 : 5)

export function reviewInvestigation(item: Investigation, response: CaseResponse): Investigation {
  if (item.status !== 'suspected') return item
  // Two independent registered records establish the fictional infringement after review.
  const evidence = item.evidence.map((record) =>
    record.verifiable
      ? {
          ...record,
          kind: 'verificada' as const,
          description: record.description.replace(/^Registro a verificar: /, ''),
        }
      : record,
  )
  const confirmed = evidence.filter((record) => record.kind === 'verificada').length >= 2
  const corrected = response === 'correct'
  const detained = confirmed && item.severity === 'grave' && item.priorConfirmed > 0 && !corrected
  const status = detained ? 'detained' : corrected ? 'corrected' : confirmed ? 'sanctioned' : 'dismissed'
  const changes = corrected
    ? stats(-correctionCost(item), 6, 6, 3, 2)
    : confirmed
      ? stats(item.severity === 'grave' ? -9 : -4, 0, 0, -3, 0)
      : stats(0, 0, 2, 1, 0)
  const resolution = detained
    ? 'Se verifican dos evidencias independientes de una infracción grave. Existe una infracción previa confirmada y no se ha ejecutado la corrección. La Comisaria Tramuntana interviene y concluye la partida.'
    : corrected
      ? confirmed
        ? 'Se confirma la infracción y se verifica la reparación financiada. El expediente se cierra con medidas correctoras.'
        : 'Se ejecutan mejoras preventivas y se cierra el expediente sin confirmar una infracción.'
      : confirmed
        ? 'La revisión confirma la infracción. La sanción prevista se aplica y se cierra el expediente administrativo.'
        : 'La documentación disponible no acredita una infracción. El expediente se archiva.'
  return {
    ...item,
    response,
    confirmed,
    status,
    resolution,
    changes,
    evidence,
  }
}
