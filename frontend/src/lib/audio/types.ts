export type MicStatus =
  | "idle"
  | "requesting"
  | "active"
  | "denied"
  | "unsupported"
  | "disabled";

export interface RoundAudioClip {
  roundNumber: number;
  wordDurationMs: number;
  durationMs: number;
  blobUrl: string;
  mimeType: string;
}

export interface VoiceSessionMetrics {
  micUsed: boolean;
  spokenWordsCount: number;
  totalTrackedWords: number;
  voiceCoveragePct: number | null;
  firstRoundClip: RoundAudioClip | null;
  fastestRoundClip: RoundAudioClip | null;
}

export interface VoiceLiveState {
  status: MicStatus;
  volumeLevel: number; // 0..1 smoothed RMS level
  isSpeaking: boolean;
  errorMessage: string | null;
}
