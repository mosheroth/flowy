/** Soft speech-synthesis helper for the AI conversation partner. */

export function speak(
  text: string,
  lang: string,
  onEnd?: () => void,
): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    onEnd?.()
    return
  }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = 0.92
  u.pitch = 1
  u.volume = 1

  const voices = window.speechSynthesis.getVoices()
  const match =
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang.startsWith(lang.slice(0, 2)))
  if (match) u.voice = match

  u.onend = () => {
    onEnd?.()
  }
  u.onerror = () => {
    onEnd?.()
  }
  window.speechSynthesis.speak(u)
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined') return
  window.speechSynthesis.cancel()
}

/** Warm the voice list (Chrome loads async). */
export function warmVoices(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  void window.speechSynthesis.getVoices()
  window.speechSynthesis.onvoiceschanged = () => {
    void window.speechSynthesis.getVoices()
  }
}
