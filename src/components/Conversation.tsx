import { useEffect, useRef, useState } from 'react'
import type { BreathSample } from '../lib/audioBreath'
import {
  getScenario,
  nextPartnerLine,
  SCENARIOS,
  type ScenarioId,
} from '../lib/conversationScenarios'
import {
  buildSessionReport,
  scoreSpeechTurn,
  type LiveSpeechSample,
  type SessionReport,
  type TurnMetrics,
} from '../lib/speechMetrics'
import { speak, stopSpeaking, warmVoices } from '../lib/speak'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { SpeechMeters } from './SpeechMeters'

type Phase = 'pick' | 'partner' | 'user' | 'report'

type Props = {
  sample: BreathSample
  micStatus: string
  onEnsureMic: () => Promise<boolean>
  onListen: (on: boolean) => void
  onStopMic: () => void
  onBack: () => void
}

const TARGET_TURNS = 4

export function Conversation({
  sample,
  micStatus,
  onEnsureMic,
  onListen,
  onStopMic,
  onBack,
}: Props) {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('cafe')
  const scenario = getScenario(scenarioId)
  const [phase, setPhase] = useState<Phase>('pick')
  const [partnerText, setPartnerText] = useState('')
  const [turnIndex, setTurnIndex] = useState(0)
  const [turns, setTurns] = useState<TurnMetrics[]>([])
  const [report, setReport] = useState<SessionReport | null>(null)

  const samplesRef = useRef<LiveSpeechSample[]>([])

  const recognition = useSpeechRecognition(scenario.lang)
  const recognitionStop = recognition.stop

  useEffect(() => {
    warmVoices()
    return () => {
      stopSpeaking()
      recognitionStop()
      onListen(false)
    }
  }, [onListen, recognitionStop])

  useEffect(() => {
    if (phase !== 'user') return
    samplesRef.current.push({
      ...sample,
      clarity: sample.clarity,
    })
  }, [sample, phase])

  const livePreview =
    phase === 'user'
      ? {
          breath: Math.round((1 - Math.min(1, sample.speed / 0.55)) * 100),
          calm: Math.round(
            (1 - Math.min(1, Math.abs(sample.level - 0.28) / 0.4)) * 100,
          ),
          diction: Math.round(
            Math.min(
              100,
              sample.clarity * 70 + (recognition.confidence || 0.45) * 30,
            ),
          ),
        }
      : { breath: 0, calm: 0, diction: 0 }

  const liveHint =
    phase !== 'user'
      ? 'הקשב, ואז ענה על נשימה רכה'
      : sample.speed > 0.5
        ? 'להאט — לרכך את זרימת האוויר'
        : sample.level > 0.55
          ? 'קצת יותר חלש — לשמור על עדינות'
          : sample.level > 0.08
            ? 'זרם טוב — להישאר יציב'
            : 'להתחיל לדבר על נשיפה רכה וקלה'

  async function beginScenario(id: ScenarioId) {
    setScenarioId(id)
    const s = getScenario(id)
    const ok = await onEnsureMic()
    if (!ok) return
    setTurns([])
    setReport(null)
    setTurnIndex(0)
    setPartnerText(s.opening)
    setPhase('partner')
    onListen(false)
    speak(s.opening, s.lang, () => {
      void startUserTurn()
    })
  }

  async function startUserTurn() {
    samplesRef.current = []
    onListen(true)
    setPhase('user')
    recognition.start()
  }

  function finishUserTurn() {
    recognition.stop()
    onListen(false)
    const transcript = recognition.transcript
    const metrics = scoreSpeechTurn(
      samplesRef.current,
      transcript,
      recognition.confidence || 0.55,
    )
    const nextTurns = [...turns, metrics]
    setTurns(nextTurns)

    if (nextTurns.length >= TARGET_TURNS) {
      stopSpeaking()
      const done = buildSessionReport(nextTurns)
      setReport(done)
      setPhase('report')
      speak(scenario.closing, scenario.lang)
      return
    }

    const line = nextPartnerLine(scenario, turnIndex, transcript)
    setTurnIndex((n) => n + 1)
    setPartnerText(line)
    setPhase('partner')
    speak(line, scenario.lang, () => {
      void startUserTurn()
    })
  }

  function endEarly() {
    recognition.stop()
    stopSpeaking()
    onListen(false)
    onStopMic()
    if (turns.length > 0) {
      setReport(buildSessionReport(turns))
      setPhase('report')
      return
    }
    onBack()
  }

  if (phase === 'pick') {
    return (
      <section className="conversation pick" dir="rtl">
        <header className="exercise-top">
          <p className="brand brand-sm">flowy</p>
          <button type="button" className="ghost" onClick={onBack}>
            חזרה
          </button>
        </header>
        <div className="conversation-main">
          <h2 className="phase-title">תרגול שיחה עם AI</h2>
          <p className="phase-sub">
            השותף שואל, אתה עונה בקול. Flowy מודד נשימה, רוגע ודיקציה בזמן אמת.
          </p>
          <ul className="scenario-list">
            {SCENARIOS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="scenario-card"
                  onClick={() => void beginScenario(s.id)}
                >
                  <strong>{s.title}</strong>
                  <span>{s.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
          {!recognition.supported && (
            <p className="mic-note warn" role="alert">
              זיהוי דיבור דורש Chrome / Edge. אפשר עדיין למדוד נשימה, אבל התמלול לא
              יעבוד כאן.
            </p>
          )}
          {micStatus === 'denied' && (
            <p className="mic-note warn" role="alert">
              צריך לאשר מיקרופון כדי לנתח את הדיבור.
            </p>
          )}
        </div>
      </section>
    )
  }

  if (phase === 'report' && report) {
    return (
      <section className="conversation report" dir="rtl">
        <header className="exercise-top">
          <p className="brand brand-sm">flowy</p>
          <button type="button" className="ghost" onClick={onBack}>
            בית
          </button>
        </header>
        <div className="conversation-main">
          <h2 className="phase-title">סיכום השיחה</h2>
          <p className="phase-sub">{report.summary}</p>
          <p className="summary-score">
            {report.overall}
            <span>ציון כללי</span>
          </p>
          <SpeechMeters
            breath={report.breath}
            calm={report.calm}
            diction={report.diction}
          />
          <ul className="coach-tips">
            {report.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          <ul className="summary-list turn-list">
            {report.turns.map((t, i) => (
              <li key={`${i}-${t.transcript}`}>
                <span>תשובה {i + 1}</span>
                <strong>{t.overall}</strong>
                <em>{t.transcript ? clip(t.transcript, 28) : '—'}</em>
              </li>
            ))}
          </ul>
          <div className="cta-row stack">
            <button
              type="button"
              className="cta"
              onClick={() => {
                stopSpeaking()
                setPhase('pick')
                setReport(null)
                setTurns([])
              }}
            >
              תרחיש אחר
            </button>
            <button type="button" className="ghost" onClick={onBack}>
              חזרה לבית
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className={`conversation ${phase}`} dir="rtl">
      <header className="exercise-top">
        <p className="brand brand-sm">flowy</p>
        <button type="button" className="ghost" onClick={endEarly}>
          סיום
        </button>
      </header>

      <div className="conversation-main">
        <p className="cycle-meta">
          {scenario.title} · {Math.min(turnIndex + 1, TARGET_TURNS)} / {TARGET_TURNS}
        </p>
        <div className={`partner-bubble ${phase === 'partner' ? 'speaking' : ''}`}>
          <span className="partner-label">AI</span>
          <p>{partnerText}</p>
        </div>

        {phase === 'user' ? (
          <>
            <h2 className="phase-title">תורך לדבר</h2>
            <p className="phase-sub">{liveHint}</p>
            <p className={`transcript ${recognition.transcript ? 'has' : ''}`}>
              {recognition.transcript || '…מקשיב'}
            </p>
            <SpeechMeters
              breath={livePreview.breath}
              calm={livePreview.calm}
              diction={livePreview.diction}
              live
            />
            <button type="button" className="cta" onClick={finishUserTurn}>
              סיימתי לענות
            </button>
          </>
        ) : (
          <>
            <h2 className="phase-title">השותף מדבר</h2>
            <p className="phase-sub">נשום לאט — התשובה שלך מיד אחרי</p>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                stopSpeaking()
                void startUserTurn()
              }}
            >
              דלג והתחל לדבר
            </button>
          </>
        )}
      </div>
    </section>
  )
}

function clip(text: string, n: number): string {
  const t = text.trim()
  if (t.length <= n) return t
  return `${t.slice(0, n - 1)}…`
}
