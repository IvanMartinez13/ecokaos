import { useState } from 'react'
import { IconArrowRight, IconBolt, IconCheck, IconAlertTriangle } from '@tabler/icons-react'
import { motion, AnimatePresence } from 'motion/react'
import { characters } from '../data/characters'
import { BackLink, Brand, Button, PageTitle, Portrait, Stats } from '../components/ui'
import { useGameStore } from '../store/game'
import { cityImage } from '../assets/paths'
import type { CSSProperties } from 'react'
import type { GameMode } from '../types/index'

export function Characters() {
  const [selected, setSelected] = useState(characters[0])
  const [confirm, setConfirm] = useState(false)
  const [mode, setMode] = useState<GameMode>('classic')
  const { game, begin, navigate } = useGameStore()
  const select = (character: typeof selected) => {
    setSelected(character)
    setConfirm(false)
  }
  return (
    <main
      className="interior-screen characters-screen"
      style={{
        backgroundImage: `linear-gradient(120deg,rgba(8,18,18,.96),rgba(8,18,18,.88)),url(${cityImage})`,
      }}
    >
      <header className="sub-header">
        <Brand compact />
        <BackLink onClick={() => navigate('menu')}>Menú principal</BackLink>
      </header>
      <div className="screen-inner">
        <PageTitle
          eyebrow="NUEVA PARTIDA"
          title="Elige tu personaje"
          description="Seis formas de cambiar el destino de Bahía Verde. ¿De qué lado estás?"
        />
        <div className="character-layout">
          <div className="character-roster" role="group" aria-label="Personajes jugables">
            {characters.map((char) => (
              <button
                key={char.id}
                className={`character-card ${selected.id === char.id ? 'selected' : ''}`}
                aria-pressed={selected.id === char.id}
                onClick={() => select(char)}
                style={{ '--character-accent': char.accent } as CSSProperties}
              >
                <Portrait character={char} />
                <span className="character-grad" />
                <div className="character-card-text">
                  <span>{char.role}</span>
                  <strong>{char.name}</strong>
                </div>
                {selected.id === char.id && (
                  <span className="selected-marker">
                    <IconCheck size={19} />
                  </span>
                )}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.aside
              className="character-detail panel"
              key={selected.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.19 }}
            >
              <div className="detail-top">
                <div className="eyebrow">
                  <span /> PERSONAJE SELECCIONADO
                </div>
                <h2>{selected.name}</h2>
                <span className="detail-role">{selected.role}</span>
              </div>
              <p>{selected.description}</p>
              <p className="personality">{selected.personality}</p>
              <div className="trait">
                <IconBolt size={20} />
                <div>
                  <strong>Fortaleza</strong>
                  <span>{selected.strength}</span>
                </div>
              </div>
              <div className="trait weakness">
                <IconAlertTriangle size={20} />
                <div>
                  <strong>Debilidad</strong>
                  <span>{selected.weakness}</span>
                </div>
              </div>
              <h3 className="mini-heading">INDICADORES INICIALES</h3>
              <Stats values={selected.initialStats} />
              <fieldset className="mode-selector">
                <legend>Modo de partida</legend>
                <label className={mode === 'classic' ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="campaign"
                    value="classic"
                    checked={mode === 'classic'}
                    onChange={() => {
                      setMode('classic')
                      setConfirm(false)
                    }}
                  />
                  <span>
                    <strong>Clásico</strong>
                    <small>2 misiones · EcoHeat y Director IA</small>
                  </span>
                </label>
                <label className={mode === 'expanded' ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="campaign"
                    value="expanded"
                    checked={mode === 'expanded'}
                    onChange={() => {
                      setMode('expanded')
                      setConfirm(false)
                    }}
                  />
                  <span>
                    <strong>Tot Inclòs · Ampliado</strong>
                    <small>4 misiones · alternativas y eventos dinámicos</small>
                  </span>
                </label>
              </fieldset>
              {confirm && (
                <p className="replace-warning" role="alert">
                  Al confirmar se sustituirá la partida guardada.
                </p>
              )}
              <Button
                className="w-full"
                onClick={() => (game && !confirm ? setConfirm(true) : begin(selected.id, mode))}
              >
                {confirm ? 'Confirmar nueva partida' : 'Jugar como ' + selected.name}
                <IconArrowRight size={20} />
              </Button>
            </motion.aside>
          </AnimatePresence>
        </div>
        <p className="fiction-note">Todos los personajes y acontecimientos son ficticios.</p>
      </div>
    </main>
  )
}
