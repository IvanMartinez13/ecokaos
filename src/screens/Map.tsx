import { useState } from 'react'
import {
  IconArrowRight,
  IconCheck,
  IconClockHour4,
  IconCompass,
  IconMapPin,
  IconFlag3,
} from '@tabler/icons-react'
import { zones, getZone } from '../data/zones'
import { getGameMissions, missionTarget } from '../data/expanded'
import { statusLabels } from '../utils/ecoheat'
import type { GameState, ZoneId } from '../types/index'
import { Button, PageTitle, GameHeader } from '../components/ui'
import { useGameStore } from '../store/game'
import { mapImage, scenePath } from '../assets/paths'

export function MapScreen({ game }: { game: GameState }) {
  const available = getGameMissions(game)
  const [filter, setFilter] = useState<ZoneId | null>(null)
  const openMission = useGameStore((state) => state.openMission)
  const done = (id: string) => game.history.some((entry) => entry.missionId === id)
  const selectedZone = filter && getZone(filter)
  const filtered = filter ? available.filter((mission) => mission.zone === filter) : available
  return (
    <main className="game-screen">
      <GameHeader game={game} />
      <div className="screen-inner map-inner">
        <PageTitle
          eyebrow="EXPLORA LA CIUDAD"
          title="Bahía Verde"
          description="Selecciona una zona del mapa o una misión para decidir el futuro de tu ciudad."
        />
        <div className="map-layout">
          <section className="map-board" aria-label="Mapa interactivo de Bahía Verde">
            <div className="map-art" style={{ backgroundImage: `url(${mapImage})` }}>
              <div className="map-grid" />
              <div className="map-compass">
                <IconCompass size={27} />
                <span>N</span>
              </div>
              {zones.map((zone) => {
                const count = available.filter(
                  (mission) => mission.zone === zone.id && !done(mission.id),
                ).length
                const completed = available.some((mission) => mission.zone === zone.id && done(mission.id))
                return (
                  <button
                    key={zone.id}
                    data-zone={zone.id}
                    className={`zone-pin ${count ? 'available' : ''} ${filter === zone.id ? 'active' : ''} ${completed && !count ? 'completed' : ''}`}
                    style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                    onClick={() => setFilter(filter === zone.id ? null : zone.id)}
                    aria-pressed={filter === zone.id}
                  >
                    <span className="pin-icon">
                      <zone.icon size={23} />
                      {count > 0 && <b>{count}</b>}
                      {completed && !count && (
                        <b>
                          <IconCheck size={12} />
                        </b>
                      )}
                    </span>
                    <span className="pin-label">{zone.name}</span>
                  </button>
                )
              })}
              <div className="map-caption">
                <IconMapPin size={16} /> MUNICIPIO DE BAHÍA VERDE
              </div>
            </div>
            <div className="map-legend">
              <span>
                <i className="legend-dot available" /> Misión disponible
              </span>
              <span>
                <i className="legend-dot complete" /> Completada
              </span>
              <span>
                <i className="legend-dot" /> Sin misión
              </span>
              <button onClick={() => setFilter(null)} className="text-button">
                Todas las zonas
              </button>
            </div>
          </section>
          <aside className="mission-log panel">
            <div className="log-heading">
              <IconFlag3 size={23} />
              <div>
                <h2>{selectedZone ? selectedZone.name : 'Misiones del personaje'}</h2>
                <p>
                  {selectedZone
                    ? selectedZone.description
                    : `${available.length - game.history.length} de ${available.length} pendientes`}
                </p>
              </div>
            </div>
            {filtered.length === 0 && (
              <p className="empty-zone">
                No hay misiones de tu personaje en esta zona. Explora otra zona o vuelve a la lista completa.
              </p>
            )}
            {filtered.map((mission) => (
              <article className={`log-card ${done(mission.id) ? 'is-done' : ''}`} key={mission.id}>
                <div
                  className="log-image"
                  style={{ backgroundImage: `url(${scenePath(getZone(mission.zone).scene)})` }}
                >
                  <span className={done(mission.id) ? 'done-tag' : 'mission-tag'}>
                    {done(mission.id) ? (
                      <>
                        <IconCheck size={14} /> Completada
                      </>
                    ) : (
                      <>
                        <span className="live-dot" /> Disponible
                      </>
                    )}
                  </span>
                </div>
                <div className="log-content">
                  <span className="log-zone">{getZone(mission.zone).name}</span>
                  <h3>{mission.title}</h3>
                  {done(mission.id) ? (
                    <p>Decisión registrada</p>
                  ) : (
                    <Button
                      variant="secondary"
                      className="w-full"
                      arrow
                      onClick={() => openMission(mission.id)}
                    >
                      Iniciar misión
                    </Button>
                  )}
                </div>
              </article>
            ))}
            {filter && (
              <button className="text-button" onClick={() => setFilter(null)}>
                Ver todas las misiones <IconArrowRight size={16} />
              </button>
            )}
            {game.mode === 'expanded' && available.length < missionTarget(game) && (
              <p className="empty-zone">
                Completa las misiones disponibles para desbloquear la siguiente operación del Director IA.
              </p>
            )}
            {game.investigations.length > 0 && (
              <section className="case-log">
                <h3>Expedientes EcoHeat</h3>
                {game.investigations.map((item) => (
                  <article key={item.id}>
                    <strong>
                      {item.id} · {item.allegation}
                    </strong>
                    <small>{statusLabels[item.status]}</small>
                  </article>
                ))}
              </section>
            )}
            {game.pending.length > 0 && (
              <div className="pending-note">
                <IconClockHour4 size={20} />
                <span>Hay consecuencias pendientes. Se harán efectivas al iniciar tu próxima misión.</span>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  )
}
