import { useCallback, useState } from 'react'
import { Home } from './components/Home'
import { Exercise } from './components/Exercise'
import { Conversation } from './components/Conversation'
import { useBreathMic } from './hooks/useBreathMic'
import { useBreathingSession } from './hooks/useBreathingSession'
import './App.css'

type Screen = 'home' | 'exercise' | 'talk'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const { status, sample, start: startMic, stop: stopMic, setListening, isLive } =
    useBreathMic()
  const {
    phase,
    cycle,
    cycles,
    progress,
    results,
    liveQuality,
    averageScore,
    start: startSession,
    stop: stopSession,
  } = useBreathingSession({ sample, setListening })

  const ensureMic = useCallback(async () => {
    return isLive || (await startMic())
  }, [isLive, startMic])

  const beginBreath = useCallback(async () => {
    const ok = await ensureMic()
    if (!ok) return
    setScreen('exercise')
    startSession()
  }, [ensureMic, startSession])

  const beginTalk = useCallback(() => {
    setScreen('talk')
  }, [])

  const endBreath = useCallback(() => {
    stopSession()
    stopMic()
    setScreen('home')
  }, [stopMic, stopSession])

  const endTalk = useCallback(() => {
    stopMic()
    setListening(false)
    setScreen('home')
  }, [setListening, stopMic])

  if (screen === 'home') {
    return (
      <Home
        onStartBreath={() => void beginBreath()}
        onStartTalk={beginTalk}
        micStatus={status}
      />
    )
  }

  if (screen === 'talk') {
    return (
      <Conversation
        sample={sample}
        micStatus={status}
        onEnsureMic={ensureMic}
        onListen={setListening}
        onStopMic={stopMic}
        onBack={endTalk}
      />
    )
  }

  return (
    <Exercise
      phase={phase}
      cycle={cycle}
      cycles={cycles}
      progress={progress}
      level={sample.level}
      speed={sample.speed}
      liveScore={liveQuality?.score ?? null}
      liveLabel={liveQuality?.label ?? null}
      results={results}
      averageScore={averageScore}
      onStop={endBreath}
      onRestart={startSession}
    />
  )
}
