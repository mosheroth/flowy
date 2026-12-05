type Props = {
  onStartBreath: () => void
  onStartTalk: () => void
  micStatus: string
}

export function Home({ onStartBreath, onStartTalk, micStatus }: Props) {
  return (
    <section className="home">
      <div className="home-atmosphere" aria-hidden="true">
        <div className="home-orb" />
      </div>
      <div className="home-content">
        <p className="brand">flowy</p>
        <h1 className="headline">Breathe out loud. Speak smoother.</h1>
        <p className="lede">
          Soft exhalation biofeedback, then short AI conversation drills that
          score breath, calm, and diction.
        </p>
        <div className="cta-row stack">
          <button type="button" className="cta" onClick={onStartBreath}>
            Start breathing
          </button>
          <button type="button" className="cta cta-secondary" onClick={onStartTalk}>
            Practice talking with AI
          </button>
        </div>
        {micStatus === 'denied' && (
          <p className="mic-note warn" role="alert">
            Microphone access is blocked. Enable it in browser settings to
            measure exhalation.
          </p>
        )}
        {micStatus === 'error' && (
          <p className="mic-note warn" role="alert">
            Couldn’t open the microphone. Check permissions and try again.
          </p>
        )}
        {micStatus === 'requesting' && (
          <p className="mic-note">Waiting for microphone permission…</p>
        )}
      </div>
    </section>
  )
}
