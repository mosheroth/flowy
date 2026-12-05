import { useCallback, useEffect, useRef, useState } from 'react'

type SpeechRecCtor = new () => SpeechRecognition

function getSpeechRecognition(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as Window & {
    SpeechRecognition?: SpeechRecCtor
    webkitSpeechRecognition?: SpeechRecCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export type RecognitionStatus =
  | 'unsupported'
  | 'idle'
  | 'listening'
  | 'error'

export function useSpeechRecognition(lang: string) {
  const recRef = useRef<SpeechRecognition | null>(null)
  const [supported] = useState(() => getSpeechRecognition() !== null)
  const [status, setStatus] = useState<RecognitionStatus>(() =>
    getSpeechRecognition() ? 'idle' : 'unsupported',
  )
  const [interim, setInterim] = useState('')
  const [finalText, setFinalText] = useState('')
  const [confidence, setConfidence] = useState(0)
  const wantedRef = useRef(false)

  const stop = useCallback(() => {
    wantedRef.current = false
    try {
      recRef.current?.stop()
    } catch {
      /* already stopped */
    }
    recRef.current = null
    setStatus((s) => (s === 'unsupported' ? s : 'idle'))
  }, [])

  const start = useCallback(() => {
    const Ctor = getSpeechRecognition()
    if (!Ctor) {
      setStatus('unsupported')
      return false
    }
    stop()
    wantedRef.current = true
    setInterim('')
    setFinalText('')
    setConfidence(0)

    const rec = new Ctor()
    rec.lang = lang
    rec.continuous = true
    rec.interimResults = true
    rec.maxAlternatives = 1

    rec.onstart = () => {
      if (wantedRef.current) setStatus('listening')
    }
    rec.onerror = () => {
      if (!wantedRef.current) return
      setStatus('error')
    }
    rec.onend = () => {
      if (!wantedRef.current) {
        setStatus((s) => (s === 'unsupported' ? s : 'idle'))
        return
      }
      // Chrome ends after pauses — restart while the user still holds the turn.
      try {
        rec.start()
      } catch {
        setStatus('idle')
      }
    }
    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interimBuf = ''
      let finalBuf = ''
      let conf = 0
      let confN = 0
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]!
        const alt = result[0]
        if (!alt) continue
        if (result.isFinal) {
          finalBuf += alt.transcript
          if (typeof alt.confidence === 'number' && alt.confidence > 0) {
            conf += alt.confidence
            confN++
          }
        } else {
          interimBuf += alt.transcript
        }
      }
      setInterim(interimBuf)
      if (finalBuf) setFinalText(finalBuf.trim())
      if (confN > 0) setConfidence(conf / confN)
    }

    recRef.current = rec
    try {
      rec.start()
      setStatus('listening')
      return true
    } catch {
      setStatus('error')
      wantedRef.current = false
      return false
    }
  }, [lang, stop])

  useEffect(() => () => stop(), [stop])

  return {
    supported,
    status,
    interim,
    finalText,
    confidence,
    transcript: (finalText || interim).trim(),
    start,
    stop,
  }
}
