import type {
  MicStatus,
  RoundAudioClip,
  VoiceLiveState,
  VoiceSessionMetrics,
} from "./types";

type StateListener = (state: VoiceLiveState) => void;

const SPEECH_THRESHOLD = 0.035;
const MAX_CLIP_DURATION_MS = 35_000;

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

/**
 * Pure TypeScript Web Audio + MediaRecorder module (framework-agnostic).
 * - Computes live RMS voice activity level (`0..1`) via AnalyserNode.
 * - Tracks per-word vocal engagement (which displayed words had detected speech).
 * - Locally captures Round 1 baseline audio and the fastest completed round audio
 *   for instant side-by-side playback on the results screen (100% in-browser).
 */
export class VoiceActivityMonitor {
  private readonly listeners = new Set<StateListener>();

  private status: MicStatus = "idle";
  private volumeLevel = 0;
  private isSpeaking = false;
  private errorMessage: string | null = null;

  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sampleBuffer: Float32Array<ArrayBuffer> | null = null;
  private rafId: number | null = null;

  // Per-word speech engagement tracking
  private currentWordKey: string | null = null;
  private trackedWordKeys = new Set<string>();
  private spokenWordKeys = new Set<string>();

  // Round audio recording state
  private activeRecorder: MediaRecorder | null = null;
  private activeChunks: Blob[] = [];
  private recordingRoundNumber: number | null = null;
  private recordingWordDurationMs = 0;
  private recordingStartedAt = 0;
  private recordingMimeType = "";

  private firstRoundClip: RoundAudioClip | null = null;
  private fastestRoundClip: RoundAudioClip | null = null;
  private pendingClipPromises: Array<Promise<void>> = [];
  private micWasEverActive = false;

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): VoiceLiveState {
    return {
      status: this.status,
      volumeLevel: this.volumeLevel,
      isSpeaking: this.isSpeaking,
      errorMessage: this.errorMessage,
    };
  }

  public async enable(): Promise<boolean> {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof window === "undefined"
    ) {
      this.setState({
        status: "unsupported",
        errorMessage: "Microphone API is unavailable in this browser.",
      });
      return false;
    }

    if (this.status === "active" && this.stream) {
      return true;
    }

    this.setState({ status: "requesting", errorMessage: null });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;

      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        this.setState({
          status: "unsupported",
          errorMessage: "Web Audio API is unavailable in this browser.",
        });
        return false;
      }

      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      this.stream = stream;
      this.audioCtx = audioCtx;
      this.analyser = analyser;
      this.sampleBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      this.micWasEverActive = true;

      this.setState({ status: "active", errorMessage: null });
      this.startMeterLoop();
      return true;
    } catch (err) {
      const denied =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      this.setState({
        status: denied ? "denied" : "unsupported",
        errorMessage: denied
          ? "Microphone permission was declined. You can continue silently or allow mic access."
          : "No microphone detected. Practice continues normally without audio.",
      });
      return false;
    }
  }

  public disable(): void {
    this.stopCurrentRecorder(false);
    this.teardownMedia();
    this.setState({
      status: "disabled",
      volumeLevel: 0,
      isSpeaking: false,
      errorMessage: null,
    });
  }

  public resetSessionTracking(): void {
    this.stopCurrentRecorder(false);
    this.trackedWordKeys.clear();
    this.spokenWordKeys.clear();
    this.currentWordKey = null;

    if (this.firstRoundClip) {
      URL.revokeObjectURL(this.firstRoundClip.blobUrl);
      this.firstRoundClip = null;
    }
    if (this.fastestRoundClip) {
      URL.revokeObjectURL(this.fastestRoundClip.blobUrl);
      this.fastestRoundClip = null;
    }
    this.pendingClipPromises = [];
  }

  public onWordDisplayed(
    roundNumber: number,
    wordIndex: number,
    wordDurationMs: number
  ): void {
    if (this.status !== "active") return;

    const key = `${roundNumber}:${wordIndex}`;
    this.currentWordKey = key;
    this.trackedWordKeys.add(key);

    if (this.isSpeaking) {
      this.spokenWordKeys.add(key);
    }

    // Start recording at word 0 of Round 1, or when entering a new faster round
    if (wordIndex === 0) {
      this.maybeStartRoundRecording(roundNumber, wordDurationMs);
    }
  }

  public onRoundCompleted(roundNumber: number, wordDurationMs: number): void {
    if (this.recordingRoundNumber === roundNumber) {
      this.stopCurrentRecorder(true, roundNumber, wordDurationMs);
    }
  }

  public async finalizeSession(): Promise<VoiceSessionMetrics> {
    if (this.activeRecorder && this.activeRecorder.state === "recording") {
      // Save in-progress clip only if we have no fastest clip yet and recorded > 600ms
      const elapsed = Date.now() - this.recordingStartedAt;
      const shouldKeep =
        elapsed >= 600 &&
        this.recordingRoundNumber !== null &&
        (!this.firstRoundClip || !this.fastestRoundClip);

      this.stopCurrentRecorder(
        shouldKeep,
        this.recordingRoundNumber ?? undefined,
        this.recordingWordDurationMs
      );
    }

    if (this.pendingClipPromises.length > 0) {
      await Promise.allSettled(this.pendingClipPromises);
      this.pendingClipPromises = [];
    }

    const totalTrackedWords = this.trackedWordKeys.size;
    const spokenWordsCount = this.spokenWordKeys.size;
    const voiceCoveragePct =
      totalTrackedWords > 0
        ? Math.round((spokenWordsCount / totalTrackedWords) * 100)
        : null;

    // Detach clips cleanly so caller owns their blob URLs on the results page
    const firstClip = this.firstRoundClip;
    const fastestClip = this.fastestRoundClip;
    this.firstRoundClip = null;
    this.fastestRoundClip = null;

    this.teardownMedia();

    return {
      micUsed: this.micWasEverActive,
      spokenWordsCount,
      totalTrackedWords,
      voiceCoveragePct,
      firstRoundClip: firstClip,
      fastestRoundClip: fastestClip,
    };
  }

  public destroy(): void {
    this.stopCurrentRecorder(false);
    this.teardownMedia();
    if (this.firstRoundClip) {
      URL.revokeObjectURL(this.firstRoundClip.blobUrl);
      this.firstRoundClip = null;
    }
    if (this.fastestRoundClip) {
      URL.revokeObjectURL(this.fastestRoundClip.blobUrl);
      this.fastestRoundClip = null;
    }
    this.listeners.clear();
  }

  private maybeStartRoundRecording(
    roundNumber: number,
    wordDurationMs: number
  ): void {
    if (!this.stream || typeof MediaRecorder === "undefined") return;

    // Record Round 1 (baseline) and any round faster than our currently stored fastest clip
    const isBaseline = roundNumber === 1 && !this.firstRoundClip;
    const isNewFastest =
      roundNumber > 1 &&
      (!this.fastestRoundClip ||
        wordDurationMs < this.fastestRoundClip.wordDurationMs);

    if (!isBaseline && !isNewFastest) {
      return;
    }

    // Stop any lingering recorder before starting fresh
    this.stopCurrentRecorder(false);

    try {
      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);

      this.activeChunks = [];
      this.recordingRoundNumber = roundNumber;
      this.recordingWordDurationMs = wordDurationMs;
      this.recordingStartedAt = Date.now();
      this.recordingMimeType = recorder.mimeType || mimeType || "audio/webm";

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.activeChunks.push(event.data);
        }
      };

      recorder.start();
      this.activeRecorder = recorder;
    } catch {
      this.activeRecorder = null;
      this.recordingRoundNumber = null;
    }
  }

  private stopCurrentRecorder(
    saveClip: boolean,
    roundNumber?: number,
    wordDurationMs?: number
  ): void {
    const recorder = this.activeRecorder;
    if (!recorder) return;

    this.activeRecorder = null;
    const capturedRound = roundNumber ?? this.recordingRoundNumber;
    const capturedSpeed = wordDurationMs ?? this.recordingWordDurationMs;
    const startedAt = this.recordingStartedAt;
    const mimeType = this.recordingMimeType;
    this.recordingRoundNumber = null;

    if (recorder.state === "inactive") {
      return;
    }

    if (!saveClip || capturedRound === null) {
      try {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.stop();
      } catch {
        // Ignore already-stopped recorder
      }
      this.activeChunks = [];
      return;
    }

    const chunksRef = this.activeChunks;
    this.activeChunks = [];

    const promise = new Promise<void>((resolve) => {
      recorder.onstop = () => {
        try {
          if (chunksRef.length > 0) {
            const blob = new Blob(chunksRef, { type: mimeType });
            if (blob.size > 0) {
              const durationMs = Math.min(
                MAX_CLIP_DURATION_MS,
                Math.max(200, Date.now() - startedAt)
              );
              const clip: RoundAudioClip = {
                roundNumber: capturedRound,
                wordDurationMs: capturedSpeed,
                durationMs,
                blobUrl: URL.createObjectURL(blob),
                mimeType,
              };

              if (capturedRound === 1) {
                if (this.firstRoundClip) {
                  URL.revokeObjectURL(this.firstRoundClip.blobUrl);
                }
                this.firstRoundClip = clip;
              } else {
                if (this.fastestRoundClip) {
                  URL.revokeObjectURL(this.fastestRoundClip.blobUrl);
                }
                this.fastestRoundClip = clip;
              }
            }
          }
        } finally {
          resolve();
        }
      };

      try {
        recorder.stop();
      } catch {
        resolve();
      }
    });

    this.pendingClipPromises.push(promise);
  }

  private startMeterLoop(): void {
    this.cancelMeterLoop();

    const sample = () => {
      if (!this.analyser || !this.sampleBuffer || this.status !== "active") {
        return;
      }

      this.analyser.getFloatTimeDomainData(this.sampleBuffer);
      let sumSquares = 0;
      for (let i = 0; i < this.sampleBuffer.length; i += 1) {
        const v = this.sampleBuffer[i];
        sumSquares += v * v;
      }
      const rms = Math.sqrt(sumSquares / this.sampleBuffer.length);
      // Normalize speech RMS nicely into 0..1 visual range
      const normalized = Math.min(1, rms * 4.5);
      const speaking = normalized >= SPEECH_THRESHOLD;

      if (speaking && this.currentWordKey) {
        this.spokenWordKeys.add(this.currentWordKey);
      }

      this.volumeLevel = normalized;
      this.isSpeaking = speaking;
      this.emit();

      // Safety cap if user stays on a very slow round
      if (
        this.activeRecorder?.state === "recording" &&
        Date.now() - this.recordingStartedAt > MAX_CLIP_DURATION_MS
      ) {
        this.stopCurrentRecorder(true);
      }

      this.rafId = window.requestAnimationFrame(sample);
    };

    this.rafId = window.requestAnimationFrame(sample);
  }

  private cancelMeterLoop(): void {
    if (this.rafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private teardownMedia(): void {
    this.cancelMeterLoop();
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.sampleBuffer = null;
    this.volumeLevel = 0;
    this.isSpeaking = false;
  }

  private setState(partial: Partial<VoiceLiveState>): void {
    if (partial.status !== undefined) this.status = partial.status;
    if (partial.volumeLevel !== undefined) this.volumeLevel = partial.volumeLevel;
    if (partial.isSpeaking !== undefined) this.isSpeaking = partial.isSpeaking;
    if (partial.errorMessage !== undefined)
      this.errorMessage = partial.errorMessage;
    this.emit();
  }

  private emit(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
