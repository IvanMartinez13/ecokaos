import type { ZoneId } from '../types/index.ts'
import { IconBuildingBank, IconHome, IconBuildingFactory2, IconCpu, IconTrees } from '@tabler/icons-react'

export const zones = [
  {
    id: 'political',
    name: 'Centro político',
    icon: IconBuildingBank,
    description: 'Gobierno, presupuestos y regulación.',
    x: 26,
    y: 20,
    scene: 0,
  },
  {
    id: 'residential',
    name: 'Barrio residencial',
    icon: IconHome,
    description: 'Convivencia, consumo y vivienda.',
    x: 23,
    y: 46,
    scene: 1,
  },
  {
    id: 'industrial',
    name: 'Puerto industrial',
    icon: IconBuildingFactory2,
    description: 'Producción, empleo y residuos.',
    x: 21,
    y: 79,
    scene: 2,
  },
  {
    id: 'technology',
    name: 'Distrito tecnológico',
    icon: IconCpu,
    description: 'Innovación, datos y energía.',
    x: 65,
    y: 16,
    scene: 3,
  },
  {
    id: 'nature',
    name: 'Zona turística y natural',
    icon: IconTrees,
    description: 'Biodiversidad, costa y turismo.',
    x: 87,
    y: 32,
    scene: 4,
  },
] as const

export const getZone = (id: ZoneId) => zones.find((zone) => zone.id === id)!
