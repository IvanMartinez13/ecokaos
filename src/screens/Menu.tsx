import {
  IconArrowRight,
  IconBook2,
  IconMapPin,
  IconPlayerPlay,
  IconRefresh,
  IconWorld,
  IconX,
} from '@tabler/icons-react'
import { motion } from 'motion/react'
import { Brand, Button, BackLink } from '../components/ui'
import { useGameStore } from '../store/game'
import { cityImage, logoImage } from '../assets/paths'
import { getCharacter } from '../data/characters'
import { missionTarget } from '../data/expanded'
import { useEffect, useRef, useState } from 'react'

export function Menu() {
  const { game, navigate, resume, reset } = useGameStore()
  const [resetOpen, setResetOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (resetOpen) dialog.current?.showModal()
  }, [resetOpen])
  const character = game && getCharacter(game.characterId)
  return (
    <main className="menu-screen" style={{ backgroundImage: `url(${cityImage})` }}>
      <div className="menu-shade" />
      <header className="menu-header">
        <Brand />
      </header>
      <motion.section
        className="menu-content"
        initial={{ opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55 }}
      >
        <div className="eyebrow">
          <span /> SIMULADOR NARRATIVO
        </div>
        <h1 className="hero-title">
          <img className="hero-logo" src={logoImage} alt="EcoKaos" />
          <span className="hero-edition">TOT INCLÒS · BAHÍA VERDE</span>
        </h1>
        <div className="hero-rule" />
        <h2>
          Tu ciudad. Tu poder.
          <br />
          <em>Tus consecuencias.</em>
        </h2>
        <p>
          Seis vidas. Una ciudad al límite. Decide el futuro de Bahía Verde entre el progreso, el poder y un
          planeta que exige respuestas.
        </p>
        <div className="menu-actions">
          <Button className="menu-action" arrow onClick={() => navigate('characters')}>
            <IconPlayerPlay size={22} stroke={2.1} /> Nueva partida
          </Button>
          {game && (
            <Button variant="secondary" className="menu-action" arrow onClick={resume}>
              <IconRefresh size={21} /> {game.phase === 'results' ? 'Ver resultados' : 'Continuar partida'}
            </Button>
          )}
          <Button variant="ghost" className="menu-action help-action" onClick={() => navigate('help')}>
            <IconBook2 size={19} /> Cómo jugar <IconArrowRight size={17} />
          </Button>
          {character && (
            <div className="save-label">
              <span>
                <span className="live-dot" /> Guardado local · {character.name} · {game.history.length}/
                {missionTarget(game)}
                misiones
              </span>
              <button onClick={() => setResetOpen(true)}>Borrar progreso</button>
            </div>
          )}
        </div>
      </motion.section>
      <div className="menu-location">
        <IconMapPin size={22} />
        <div>
          <b>Bahía Verde</b>
          <span>Costa mediterránea · Ciudad ficticia</span>
        </div>
      </div>
      <footer className="menu-footer">
        <span>
          <IconWorld size={16} /> <span>SIMULACIÓN NARRATIVA · 6 PERSONAJES</span>
        </span>
        <span>
          EDICIÓN HACKATÓN <i /> V0.1
        </span>
      </footer>
      {resetOpen && (
        <dialog
          ref={dialog}
          className="dialog-panel"
          onCancel={() => setResetOpen(false)}
          aria-labelledby="reset-title"
        >
          <button className="close-button" onClick={() => setResetOpen(false)} aria-label="Cerrar">
            <IconX />
          </button>
          <h2 id="reset-title">¿Borrar la partida?</h2>
          <p>Se eliminarán los indicadores y el historial de tu partida guardada.</p>
          <Button
            autoFocus
            onClick={() => {
              reset()
              setResetOpen(false)
            }}
          >
            Borrar progreso
          </Button>
          <Button variant="secondary" onClick={() => setResetOpen(false)}>
            Cancelar
          </Button>
        </dialog>
      )}
    </main>
  )
}

export function Help() {
  const navigate = useGameStore((state) => state.navigate)
  return (
    <main
      className="interior-screen help-screen"
      style={{
        backgroundImage: `linear-gradient(90deg,rgba(8,19,18,.96),rgba(8,19,18,.78)),url(${cityImage})`,
      }}
    >
      <header className="sub-header">
        <Brand compact />
        <BackLink onClick={() => navigate('menu')}>Menú principal</BackLink>
      </header>
      <div className="help-wrap">
        <div className="eyebrow">
          <span /> MANUAL DE CAMPO
        </div>
        <h1>Cómo jugar</h1>
        <p className="lead">
          Cada decisión tiene consecuencias. Tu misión es dirigir Bahía Verde según tus prioridades y afrontar
          el resultado.
        </p>
        <div className="help-steps">
          {[
            [
              '01',
              'Elige tu personaje',
              'Cada uno tiene recursos, objetivos y dos misiones base. En Tot Inclòs se desbloquean dos misiones adicionales.',
            ],
            [
              '02',
              'Explora Bahía Verde',
              'Selecciona una misión disponible en el mapa. Puedes resolverlas en el orden que prefieras.',
            ],
            [
              '03',
              'Toma decisiones',
              'Elige entre tres alternativas o delega en OpenAI. EcoHeat registra indicios, investigaciones y resoluciones. Los efectos diferidos llegan al iniciar otra misión o al final.',
            ],
            [
              '04',
              'Conoce tus consecuencias',
              'Lee El Eco de Bahía, aprende de la decisión y descubre tu perfil final. Si economía o legalidad llegan a cero, tu partida termina.',
            ],
          ].map(([no, title, desc]) => (
            <article key={no}>
              <span>{no}</span>
              <div>
                <h2>{title}</h2>
                <p>{desc}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="help-note">
          <h3>Puntuación final</h3>
          <p>
            Medio ambiente y legalidad 25% cada uno, economía 20%, bienestar y reputación 15% cada uno. El
            progreso se guarda automáticamente en este navegador.
          </p>
          <p>
            La ciudad, las personas y las consecuencias son ficticias. Los contenidos educativos presentan
            principios generales de sostenibilidad.
          </p>
        </div>
        <Button arrow onClick={() => navigate('characters')}>
          Empezar a jugar
        </Button>
      </div>
    </main>
  )
}
