import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useGameStore } from './store/game'
import { Menu, Help } from './screens/Menu'
import { Characters } from './screens/Characters'
import { MapScreen } from './screens/Map'
import { MissionScreen } from './screens/Mission'
import { ConsequenceScreen } from './screens/Consequence'
import { Results } from './screens/Results'
import { InvestigationScreen } from './screens/Investigation'
import { cityImage, logoImage, mapImage, portraitPath, scenePath } from './assets/paths'
import { characters } from './data/characters'
import { BackgroundMusic } from './components/BackgroundMusic'

function ScreenFrame({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    const heading = frame.current?.querySelector<HTMLElement>('main h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [])
  return (
    <motion.div
      ref={frame}
      initial={{ opacity: 0.86, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0.82, y: -3 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

export default function App() {
  const { game, screen, enrich } = useGameStore()
  useEffect(() => {
    if (game && screen === game.phase) void enrich()
  }, [game, screen, enrich])
  useEffect(() => {
    // All art is local. Warm the image cache for uninterrupted screen transitions.
    const paths = [
      logoImage,
      cityImage,
      mapImage,
      '/assets/characters/verdos.webp',
      '/assets/characters/tramuntana.webp',
      '/assets/characters/pepa.webp',
      '/assets/scenarios/intervention.webp',
      ...characters.map((character) => portraitPath(character.portrait)),
      ...Array.from({ length: 6 }, (_, i) => scenePath(i)),
    ]
    const preload = paths.map((path) => {
      const image = new Image()
      image.src = path
      return image
    })
    return () => {
      preload.length = 0
    }
  }, [])
  const content =
    screen === 'characters' ? (
      <Characters />
    ) : screen === 'help' ? (
      <Help />
    ) : screen === 'map' && game ? (
      <MapScreen game={game} />
    ) : screen === 'mission' && game ? (
      <MissionScreen game={game} />
    ) : screen === 'consequence' && game ? (
      <ConsequenceScreen game={game} />
    ) : (screen === 'investigation' || screen === 'detention') && game ? (
      <InvestigationScreen game={game} />
    ) : screen === 'results' && game ? (
      <Results game={game} />
    ) : (
      <Menu />
    )
  return (
    <MotionConfig reducedMotion="user">
      <BackgroundMusic />
      <AnimatePresence mode="wait" initial={false}>
        <ScreenFrame key={screen}>{content}</ScreenFrame>
      </AnimatePresence>
    </MotionConfig>
  )
}
