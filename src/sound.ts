let audio: AudioContext | null = null

/** A square-wave beep, like an old game console. */
function beep(frequency: number, seconds: number, delay = 0) {
  if (!('AudioContext' in window)) return
  audio ??= new AudioContext()
  void audio.resume()
  const start = audio.currentTime + delay
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.type = 'square'
  tone.frequency.value = frequency
  volume.gain.setValueAtTime(0.04, start)
  volume.gain.exponentialRampToValueAtTime(0.001, start + seconds)
  tone.connect(volume).connect(audio.destination)
  tone.start(start)
  tone.stop(start + seconds)
}

export const playTick = () => beep(520, 0.04)
export const playWin = () => [523, 659, 784, 1047, 784, 1047].forEach((note, i) => beep(note, 0.16, i * 0.11))
