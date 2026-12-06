export function speakEnglish(
  text: string,
  accent: 'US' | 'UK' = 'US',
  rate = 0.92
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent === 'UK' ? 'en-GB' : 'en-US';
  utterance.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const targetLang = accent === 'UK' ? 'en-GB' : 'en-US';
  const preferredVoice =
    voices.find((v) => v.lang === targetLang && !v.localService) ||
    voices.find((v) => v.lang === targetLang) ||
    voices.find((v) => v.lang.startsWith('en'));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  window.speechSynthesis.speak(utterance);
}
