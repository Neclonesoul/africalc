export function tactileFeedback(sound: boolean, haptic: boolean): void {
  if (haptic && 'vibrate' in navigator) navigator.vibrate(8);
  if (!sound) return;
  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass(); const oscillator = context.createOscillator(); const gain = context.createGain();
    oscillator.type = 'square'; oscillator.frequency.value = 680; gain.gain.setValueAtTime(0.025, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.025); oscillator.connect(gain).connect(context.destination);
    oscillator.start(); oscillator.stop(context.currentTime + 0.026); oscillator.addEventListener('ended', () => void context.close());
  } catch { /* enhancement only */ }
}
