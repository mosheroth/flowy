/** Live speech-performance metrics from mic + recognition. */

import type { BreathSample } from './audioBreath'
import { AUDIBLE_LEVEL } from './audioBreath'

export type TurnMetrics = {
  /** Soft pre-speech / mid-phrase airflow steadiness 0–100. */
  breath: number
  /** Volume & pace stability 0–100. */
  calm: number
  /** Clarity proxy from spectral energy + ASR confidence 0–100. */
  diction: number
  /** Overall blended score 0–100. */
  overall: number
  meanLevel: number
  meanSpeed: number
  levelVariance: number
  meanClarity: number
  pauseRatio: number
  durationMs: number
  transcript: string
  confidence: number
}

export type LiveSpeechSample = BreathSample & {
  /** 0–1 high-band clarity (diction proxy). */
  clarity: number
}

export type SessionReport = {
  turns: TurnMetrics[]
  breath: number
  calm: number
  diction: number
  overall: number
  tips: string[]
  summary: string
}

function variance(values: number[]): number {
  if (values.length < 2) return 0
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const sum = values.reduce((a, v) => a + (v - mean) ** 2, 0)
  return sum / values.length
}

function clampScore(n: number): number {
  return Math.round(Math.max(0, Math.min(100, n)))
}

export function scoreSpeechTurn(
  samples: LiveSpeechSample[],
  transcript: string,
  confidence: number,
): TurnMetrics {
  const durationMs =
    samples.length >= 2
      ? samples[samples.length - 1]!.timestamp - samples[0]!.timestamp
      : 0

  if (samples.length < 6) {
    return {
      breath: 0,
      calm: 0,
      diction: Math.round((confidence || 0) * 40),
      overall: Math.round((confidence || 0) * 30),
      meanLevel: 0,
      meanSpeed: 0,
      levelVariance: 0,
      meanClarity: 0,
      pauseRatio: 1,
      durationMs,
      transcript,
      confidence,
    }
  }

  const clarities = samples.map((s) => s.clarity)
  const audible = samples.filter((s) => s.level >= AUDIBLE_LEVEL)
  const pauseRatio = 1 - audible.length / samples.length
  const meanLevel = audible.length
    ? audible.reduce((a, s) => a + s.level, 0) / audible.length
    : 0
  const meanSpeed = audible.length
    ? audible.reduce((a, s) => a + s.speed, 0) / audible.length
    : 0
  const meanClarity = audible.length
    ? audible.reduce((a, s) => a + s.clarity, 0) / audible.length
    : clarities.reduce((a, c) => a + c, 0) / clarities.length
  const levelVariance = variance(audible.map((s) => s.level))

  // Soft continuous airflow with gentle pauses between phrases.
  const speedFit = 1 - Math.min(1, meanSpeed / 0.55)
  const levelFit = 1 - Math.min(1, Math.abs(meanLevel - 0.28) / 0.35)
  const pauseFit = pauseRatio > 0.08 && pauseRatio < 0.45 ? 1 : 0.55
  const breath = clampScore((speedFit * 0.45 + levelFit * 0.35 + pauseFit * 0.2) * 100)

  // Calm = stable loudness + not rushing (longer turns with steadier level).
  const stability = 1 - Math.min(1, levelVariance / 0.045)
  const pace =
    durationMs > 0 && transcript.trim().length > 0
      ? (() => {
          const words = transcript.trim().split(/\s+/).length
          const wpm = words / (durationMs / 60000)
          // Comfortable conversational band ~90–150 wpm.
          if (wpm < 60) return 0.7
          if (wpm > 190) return 0.45
          if (wpm >= 90 && wpm <= 150) return 1
          return 0.8
        })()
      : 0.7
  const calm = clampScore((stability * 0.6 + pace * 0.4) * 100)

  const clarityFit = Math.min(1, meanClarity / 0.55)
  const confFit = Math.max(0.25, Math.min(1, confidence || 0.55))
  const lengthFit = transcript.trim().length >= 8 ? 1 : 0.65
  const diction = clampScore((clarityFit * 0.45 + confFit * 0.4 + lengthFit * 0.15) * 100)

  const overall = clampScore(breath * 0.34 + calm * 0.33 + diction * 0.33)

  return {
    breath,
    calm,
    diction,
    overall,
    meanLevel,
    meanSpeed,
    levelVariance,
    meanClarity,
    pauseRatio,
    durationMs,
    transcript,
    confidence,
  }
}

export function buildSessionReport(turns: TurnMetrics[]): SessionReport {
  if (turns.length === 0) {
    return {
      turns,
      breath: 0,
      calm: 0,
      diction: 0,
      overall: 0,
      tips: ['ענה לפחות פעם אחת כדי ש־Flowy יוכל להקשיב לנשימה ולדיבור.'],
      summary: 'עדיין לא נקלטו תשובות בדיבור.',
    }
  }

  const avg = (key: keyof Pick<TurnMetrics, 'breath' | 'calm' | 'diction' | 'overall'>) =>
    clampScore(turns.reduce((a, t) => a + t[key], 0) / turns.length)

  const breath = avg('breath')
  const calm = avg('calm')
  const diction = avg('diction')
  const overall = avg('overall')

  const tips: string[] = []
  if (breath < 70) {
    tips.push('לפני כל תשובה: שאיפה שקטה מהאף, ואז התחלה רכה על נשיפה.')
  }
  if (calm < 70) {
    tips.push('שמור על עוצמה אחידה — אם מרגישים ריצה, עצור באמצע המשפט והמשך בעדינות.')
  }
  if (diction < 70) {
    tips.push('פתח קצת יותר את הצליל הראשון בכל משפט, וסיים ברור את סופי המילים.')
  }
  if (breath >= 70 && calm >= 70 && diction >= 70) {
    tips.push('איזון יפה — המשך לחבר נשימה רכה למילה הראשונה בכל תשובה.')
  }
  if (tips.length < 2) {
    tips.push('תרגול יומי קצר עדיף על שיחה ארוכה ומתוחה. תרחיש אחד ביום מספיק.')
  }

  let summary = 'הדיבור החזיק מעמד תחת שיחה קלה.'
  if (overall >= 80) summary = 'זרימת אוויר יציבה וקצב ברור — זה הטווח ש־Flowy מחפש.'
  else if (overall >= 65) summary = 'בסיס טוב. לרכך עוד את ההתחלה ולשמור הפסקות נשימה שקטות בין משפטים.'
  else if (overall >= 45) summary = 'הורגשה מעט מתח. להאט את תחילת כל תשובה ולרכב על נשיפה רכה יותר.'
  else summary = 'נשמעו מאמץ או ריצה. לאפס עם נשימה אחת מונחית, ואז לענות במשפטים קצרים.'

  return { turns, breath, calm, diction, overall, tips, summary }
}
