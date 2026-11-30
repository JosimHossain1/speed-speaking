export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

function pickEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  return (
    voices.find((v) => v.lang === "en-US" && v.localService) ??
    voices.find((v) => v.lang.startsWith("en-US")) ??
    voices.find((v) => v.lang.startsWith("en-GB")) ??
    voices.find((v) => v.lang.startsWith("en")) ??
    null
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel edge cases
  }
}

export function speakText(
  text: string,
  options: { rate?: number; onStart?: () => void; onEnd?: () => void } = {}
): boolean {
  if (!isSpeechSupported()) return false;
  const cleaned = text.trim();
  if (!cleaned) return false;

  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = "en-US";
  utterance.rate = Math.max(0.6, Math.min(1.6, options.rate ?? 0.96));
  utterance.pitch = 1;

  const voice = pickEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();

  window.speechSynthesis.speak(utterance);
  return true;
}

export function speakWord(word: string): boolean {
  const cleaned = word.replace(/^["'([{]+|["')\]}.,!?;:]+$/g, "").trim();
  if (!cleaned) return false;
  return speakText(cleaned, { rate: 0.92 });
}
