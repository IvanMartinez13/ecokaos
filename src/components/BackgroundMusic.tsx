import { useEffect, useRef, useState } from 'react'
import { IconVolume, IconVolumeOff } from '@tabler/icons-react'

const preferenceKey = 'ecokaos-music-enabled'

function musicEnabled() {
  try {
    return localStorage.getItem(preferenceKey) !== 'false'
  } catch {
    return true
  }
}

export function BackgroundMusic() {
  const audio = useRef<HTMLAudioElement>(null)
  const [enabled, setEnabled] = useState(musicEnabled)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const player = audio.current
    if (!player) return
    let active = true
    const play = () => {
      if (!enabled || !player.paused) return
      void player.play().catch(() => {
        if (active) setPlaying(false)
      })
    }
    const onPlay = () => { if (active) setPlaying(true) }
    const onPause = () => { if (active) setPlaying(false) }
    player.addEventListener('play', onPlay)
    player.addEventListener('pause', onPause)
    if (enabled) {
      player.volume = 0.35
      play()
      // Browsers may require a user gesture before allowing audible playback.
      window.addEventListener('pointerdown', play)
      window.addEventListener('keydown', play)
    } else {
      player.pause()
    }
    return () => {
      active = false
      player.removeEventListener('play', onPlay)
      player.removeEventListener('pause', onPause)
      window.removeEventListener('pointerdown', play)
      window.removeEventListener('keydown', play)
      player.pause()
    }
  }, [enabled])

  function toggle() {
    // When autoplay was blocked, this first click starts playback.
    const next = enabled && !playing ? true : !enabled
    if (next === enabled) {
      void audio.current?.play().catch(() => setPlaying(false))
    }
    setEnabled(next)
    try { localStorage.setItem(preferenceKey, String(next)) } catch { /* Storage is optional. */ }
  }

  return (
    <>
      <audio ref={audio} src="/audio/ecokaos.mp3" loop preload="auto" />
      <button
        type="button"
        className="music-control"
        onClick={toggle}
        aria-label={playing ? 'Silenciar música' : 'Activar música'}
        title={playing ? 'Silenciar música' : 'Activar música'}
      >
        {playing ? <IconVolume size={21} /> : <IconVolumeOff size={21} />}
      </button>
    </>
  )
}
