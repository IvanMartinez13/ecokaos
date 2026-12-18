import type { Character, GameStats } from '../types/index.ts'

export const stats = (
  economy: number,
  environment: number,
  legal: number,
  reputation: number,
  wellbeing: number,
): GameStats => ({ economy, environment, legal, reputation, wellbeing })

export const characters: Character[] = [
  {
    id: 'rump',
    name: 'D. Rump',
    role: 'Presidente nacional',
    description:
      'El poder es suyo. Las cámaras también. Promete una Bahía Verde imparable, aunque el planeta tenga otros planes.',
    personality: 'Populista, ambicioso, mediático y obsesionado con el crecimiento.',
    strength: 'Presupuestos, regulación y diplomacia',
    weakness: 'Prioriza el titular y el crecimiento inmediato',
    initialStats: stats(83, 39, 43, 74, 52),
    portrait: 0,
    accent: '#e8a65a',
  },
  {
    id: 'rancio',
    name: 'El Rancio',
    role: 'Presidente de una comunidad de vecinos',
    description:
      'Conoce cada contador, cada cubo de basura y cada deuda de la finca. En su portal nadie se libra de una junta.',
    personality: 'Cascarrabias, controlador, orgulloso y preocupado por los gastos.',
    strength: 'Convivencia, residuos y eficiencia doméstica',
    weakness: 'Escasa tolerancia a la inversión y al cambio',
    initialStats: stats(58, 49, 72, 43, 64),
    portrait: 1,
    accent: '#b7ac7d',
  },
  {
    id: 'chispas',
    name: 'Elon Chispas',
    role: 'Multimillonario tecnológico',
    description:
      'Sueña con electrificar el mañana antes de que termine el trimestre. La ciudad es su laboratorio.',
    personality: 'Visionario, excéntrico y obsesionado con la innovación.',
    strength: 'IA, movilidad eléctrica e infraestructura',
    weakness: 'Subestima costes ambientales y sociales',
    initialStats: stats(88, 52, 48, 69, 46),
    portrait: 2,
    accent: '#55d7df',
  },
  {
    id: 'pachuli',
    name: 'El Pachuli',
    role: 'Magnate de la industria textil',
    description:
      'Millones de prendas, miles de toneladas de residuos y una hoja de cálculo que siempre exige más beneficios.',
    personality: 'Pragmático, ambicioso y preocupado por la rentabilidad.',
    strength: 'Producción, logística y economía circular',
    weakness: 'Presión constante por el margen comercial',
    initialStats: stats(80, 31, 40, 60, 57),
    portrait: 3,
    accent: '#dc8c91',
  },
  {
    id: 'greta',
    name: 'Greta Ecofuria',
    role: 'Activista medioambiental',
    description:
      'No piensa esperar otra década. Moviliza a la ciudad para defender sus ecosistemas y exigir un futuro habitable.',
    personality: 'Idealista, reivindicativa, comprometida e inconformista.',
    strength: 'Biodiversidad, clima y movilización',
    weakness: 'Recursos económicos y capacidad negociadora limitados',
    initialStats: stats(37, 84, 76, 62, 71),
    portrait: 4,
    accent: '#aadb78',
  },
  {
    id: 'garrapatera',
    name: 'La Garrapatera',
    role: 'Presidenta autonómica',
    description:
      'Entre un paseo marítimo y una rueda de prensa, calcula cuántos votos vale cada gota de agua.',
    personality: 'Carismática, polémica, competitiva y pendiente de su popularidad.',
    strength: 'Urbanismo, turismo, agua y políticas regionales',
    weakness: 'El ciclo electoral condiciona sus prioridades',
    initialStats: stats(67, 45, 54, 82, 61),
    portrait: 5,
    accent: '#e5cda9',
  },
]
export const getCharacter = (id: string) => characters.find((character) => character.id === id)
