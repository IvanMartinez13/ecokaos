import type { Mission } from '../types/index.ts'

export type DirectorKind = 'mission' | 'consequence' | 'dialogue' | 'summary'
const text = { type: 'string' }
const object = (properties: Record<string, unknown>) => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
})

export function directorSchema(kind: DirectorKind, mission?: Mission) {
  switch (kind) {
    case 'mission':
      return object({
        title: text,
        context: text,
        alternatives: {
          type: 'array',
          items: object({
            id: { type: 'string', enum: mission?.decisions.map((d) => d.id) },
            title: text,
            narrative: text,
          }),
        },
      })
    case 'consequence':
      return object({
        consequence: text,
        education: text,
        headline: text,
        subtitle: text,
        article: text,
        impact: { type: 'string', enum: ['Moderado', 'Alto', 'Crítico'] },
        dialogue: text,
        eventTitle: text,
        eventDescription: text,
      })
    case 'dialogue':
      return object({ dialogue: text })
    case 'summary':
      return object({ summary: text })
  }
}

export interface MissionNarrative {
  title: string
  context: string
  alternatives: { id: string; title: string; narrative: string }[]
}
export interface OutcomeNarrative {
  consequence: string
  education: string
  headline: string
  subtitle: string
  article: string
  impact: 'Moderado' | 'Alto' | 'Crítico'
  dialogue: string
  eventTitle: string
  eventDescription: string
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

function stringFields(
  value: Record<string, unknown>,
  fields: Record<string, number>,
  allowEmpty: string[] = [],
) {
  return (
    Object.keys(value).length === Object.keys(fields).length &&
    Object.entries(fields).every(([key, max]) => {
      const field = value[key]
      return typeof field === 'string' && (allowEmpty.includes(key) || !!field.trim()) && field.length <= max
    })
  )
}

export function validateMission(value: unknown, mission: Mission): value is MissionNarrative {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 3 ||
    typeof value.title !== 'string' ||
    !value.title.trim() ||
    value.title.length > 95 ||
    typeof value.context !== 'string' ||
    !value.context.trim() ||
    value.context.length > 1100 ||
    !Array.isArray(value.alternatives) ||
    value.alternatives.length !== 3
  )
    return false
  const alternatives = value.alternatives
  return mission.decisions.every(
    (decision) =>
      alternatives.filter(
        (item) =>
          isObject(item) &&
          item.id === decision.id &&
          stringFields(item, { id: 100, title: 90, narrative: 350 }),
      ).length === 1,
  )
}

export function validateOutcome(value: unknown): value is OutcomeNarrative {
  return (
    isObject(value) &&
    stringFields(
      value,
      {
        consequence: 900,
        education: 600,
        headline: 140,
        subtitle: 180,
        article: 1100,
        impact: 20,
        dialogue: 400,
        eventTitle: 100,
        eventDescription: 400,
      },
      ['eventTitle', 'eventDescription'],
    ) &&
    ['Moderado', 'Alto', 'Crítico'].includes(String(value.impact))
  )
}

export function validateDialogue(value: unknown): value is { dialogue: string } {
  return isObject(value) && stringFields(value, { dialogue: 650 })
}

export function validateSummary(value: unknown): value is { summary: string } {
  return isObject(value) && stringFields(value, { summary: 1400 })
}

export function validateDirector(kind: DirectorKind, value: unknown, mission?: Mission) {
  switch (kind) {
    case 'mission':
      return !!mission && validateMission(value, mission)
    case 'consequence':
      return validateOutcome(value)
    case 'dialogue':
      return validateDialogue(value)
    case 'summary':
      return validateSummary(value)
  }
}
