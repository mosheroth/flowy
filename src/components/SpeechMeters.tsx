type Props = {
  breath: number
  calm: number
  diction: number
  live?: boolean
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="speech-meter">
      <div className="speech-meter-top">
        <span>{label}</span>
        <strong>{Math.round(value)}</strong>
      </div>
      <div className="speech-meter-track">
        <div
          className="speech-meter-fill"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  )
}

export function SpeechMeters({ breath, calm, diction, live }: Props) {
  return (
    <div className={`speech-meters ${live ? 'live' : ''}`}>
      <Meter label="נשימה" value={breath} />
      <Meter label="רוגע" value={calm} />
      <Meter label="דיקציה" value={diction} />
    </div>
  )
}
