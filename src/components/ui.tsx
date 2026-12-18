import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCoin,
  IconHeartHandshake,
  IconLeaf,
  IconScale,
  IconUsers,
  IconDeviceFloppy,
  IconMenu2,
  IconStarFilled,
  IconStar,
} from '@tabler/icons-react'
import { motion, useReducedMotion } from 'motion/react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import type { Character, GameState, GameStats, StatKey } from '../types/index.ts'
import { statKeys } from '../utils/engine.ts'
import { getCharacter } from '../data/characters.ts'
import { logoImage, portraitPath } from '../assets/paths'
import { useGameStore } from '../store/game'
import { missionTarget } from '../data/expanded'
import { heatLabels } from '../utils/ecoheat'

export const statInfo = {
  economy: { label: 'Economía', short: 'Economía', color: '#f1b85c', icon: IconCoin },
  environment: { label: 'Medio ambiente', short: 'Ambiente', color: '#9ae66d', icon: IconLeaf },
  legal: { label: 'Cumplimiento legal', short: 'Legalidad', color: '#67c9f5', icon: IconScale },
  reputation: { label: 'Reputación pública', short: 'Reputación', color: '#d3a6f5', icon: IconUsers },
  wellbeing: { label: 'Bienestar social', short: 'Bienestar', color: '#f39789', icon: IconHeartHandshake },
} satisfies Record<StatKey, { label: string; short: string; color: string; icon: typeof IconCoin }>

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'brand compact' : 'brand'}>
      <img src={logoImage} alt="EcoKaos" />
    </div>
  )
}

export function Button({
  children,
  variant = 'primary',
  arrow = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  arrow?: boolean
}) {
  return (
    <button type="button" className={`game-button ${variant} ${className}`} {...props}>
      <span>{children}</span>
      {arrow && <IconArrowRight size={20} stroke={2.3} />}
    </button>
  )
}

export function BackLink({ children = 'Volver', onClick }: { children?: ReactNode; onClick: () => void }) {
  return (
    <button className="back-link" onClick={onClick}>
      <IconArrowLeft size={18} />
      {children}
    </button>
  )
}

export function Portrait({ character, className = '' }: { character: Character; className?: string }) {
  return (
    <img
      className={`portrait ${className}`}
      src={portraitPath(character.portrait)}
      alt={`Retrato de ${character.name}`}
    />
  )
}

export function Stats({
  values,
  changes,
  compact = false,
  from,
}: {
  values: GameStats
  changes?: GameStats
  compact?: boolean
  from?: GameStats
}) {
  const reduced = useReducedMotion()
  return (
    <div className={`stat-list ${compact ? 'compact-stats' : ''}`}>
      {statKeys.map((key) => {
        const { label, short, color, icon: Icon } = statInfo[key]
        const change = changes?.[key]
        return (
          <div className="stat" key={key} style={{ '--stat-color': color } as CSSProperties}>
            <div className="stat-heading">
              <span className="stat-label">
                <Icon size={compact ? 17 : 20} stroke={1.8} />
                <span>{compact ? short : label}</span>
              </span>
              <strong>
                {values[key]}
                <small>/100</small>
              </strong>
            </div>
            <div
              className="stat-meter"
              role="progressbar"
              aria-label={label}
              aria-valuenow={values[key]}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <motion.span
                initial={from && !reduced ? { width: `${from[key]}%` } : false}
                animate={{ width: `${values[key]}%` }}
                transition={{ duration: reduced ? 0 : 0.65, ease: 'easeOut' }}
              />
            </div>
            {change !== undefined && (
              <motion.span
                className={`stat-delta ${change > 0 ? 'positive' : change < 0 ? 'negative' : ''}`}
                initial={{ opacity: 0, y: reduced ? 0 : 5 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {change > 0 ? '+' : ''}
                {change} puntos
              </motion.span>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function Changes({ changes }: { changes: GameStats }) {
  return (
    <div className="change-row">
      {statKeys
        .filter((key) => changes[key] !== 0)
        .map((key) => {
          const { icon: Icon, label } = statInfo[key]
          return (
            <span key={key} className={changes[key] > 0 ? 'positive' : 'negative'} title={label}>
              <Icon size={15} />
              <span className="sr-only">{label} </span>
              {changes[key] > 0 ? '+' : ''}
              {changes[key]}
            </span>
          )
        })}
    </div>
  )
}

export function EcoHeat({ game }: { game: GameState }) {
  const heat = game.ecoHeat
  return (
    <div
      className={`ecoheat heat-${heat}`}
      role="status"
      aria-label={`EcoHeat ${heat} de 5. ${heatLabels[heat]}`}
    >
      <div className="ecoheat-heading">
        <strong>ECOHEAT</strong>
        <span>{heat}/5</span>
      </div>
      <div className="heat-stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <motion.span
            key={i}
            animate={{ scale: i < heat ? [1, 1.18, 1] : 1 }}
            transition={{ duration: 0.35, delay: i * 0.06 }}
          >
            {i < heat ? <IconStarFilled size={21} /> : <IconStar size={21} />}
          </motion.span>
        ))}
      </div>
      <small>{heatLabels[heat]}</small>
    </div>
  )
}

export function GameHeader({ game }: { game: GameState }) {
  const character = getCharacter(game.characterId)!
  const menu = useGameStore((state) => state.navigate)
  return (
    <header className="game-header">
      <div className="game-header-top">
        <Brand compact />
        <span className="header-location">
          <span className="live-dot" /> BAHÍA VERDE
        </span>
        <button className="menu-link" onClick={() => menu('menu')} aria-label="Volver al menú y guardar">
          <IconDeviceFloppy size={17} />
          <span>Partida guardada</span>
          <IconMenu2 size={21} />
        </button>
      </div>
      <div className="hud">
        <div className="hud-player">
          <Portrait character={character} />
          <div>
            <strong>{character.name}</strong>
            <span>{character.role}</span>
          </div>
        </div>
        <Stats values={game.stats} compact />
        <EcoHeat game={game} />
        <div className="hud-progress">
          <span>MISIONES</span>
          <strong>
            {game.history.length}
            <small>/{missionTarget(game)}</small>
          </strong>
          <div className="progress-pips">
            {Array.from({ length: missionTarget(game) }, (_, i) => i).map((i) => (
              <i key={i} className={i < game.history.length ? 'done' : ''}>
                {i < game.history.length && <IconCheck size={12} />}
              </i>
            ))}
          </div>
        </div>
      </div>
    </header>
  )
}

export function PageTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description?: string
}) {
  return (
    <div className="page-title">
      <div className="eyebrow">
        <span />
        {eyebrow}
      </div>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  )
}
