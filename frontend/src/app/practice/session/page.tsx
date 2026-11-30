"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { maskTokenForRound, type SessionSummary } from "@/lib/speed-engine";
import { MetronomeEngine, speakText, stopSpeaking } from "@/lib/audio";
import { practiceApi, statisticsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import { useAudioClipStore } from "@/store/audioClipStore";
import { useSpeedEngine } from "@/hooks/useSpeedEngine";
import { useVoiceMonitor } from "@/hooks/useVoiceMonitor";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useScrollLock } from "@/hooks/useScrollLock";
import { PracticeHud } from "@/components/practice/PracticeHud";
import { WordStage } from "@/components/practice/WordStage";
import { PracticeControls } from "@/components/practice/PracticeControls";

export default function ActivePracticePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const {
    config,
    playlist,
    playlistIndex,
    playlistTitle,
    setLastResult,
  } = usePracticeStore();
  const setAudioMetrics = useAudioClipStore((s) => s.setMetrics);

  const backendSessionIdRef = useRef<string | null>(null);
  const finalizingRef = useRef(false);
  const lastSyncTimestampRef = useRef(0);
  const metronomeRef = useRef<MetronomeEngine | null>(null);

  const [metronomeOn, setMetronomeOn] = useState<boolean>(
    config.metronomeEnabled ?? false
  );
  const [personalBestMs, setPersonalBestMs] = useState<number | null>(null);

  useScrollLock(true);

  const hasValidSentence = Boolean(
    config.sentenceText && config.sentenceText.trim().length >= 2
  );

  // Initialize studio metronome
  useEffect(() => {
    const metronome = new MetronomeEngine();
    metronome.setEnabled(config.metronomeEnabled ?? false);
    metronomeRef.current = metronome;

    return () => {
      metronome.destroy();
      metronomeRef.current = null;
      stopSpeaking();
    };
  }, [config.metronomeEnabled]);

  // Fetch personal best ghost marker for authenticated speakers
  useEffect(() => {
    if (!user || !hasValidSentence) {
      setPersonalBestMs(null);
      return;
    }
    statisticsApi
      .getPersonalBest(config.sentenceText)
      .then((res) => setPersonalBestMs(res.bestSpeedMs))
      .catch(() => setPersonalBestMs(null));
  }, [user, hasValidSentence, config.sentenceText]);

  const {
    liveState: voiceState,
    enableMic,
    toggleMic,
    resetTracking,
    notifyWordDisplayed,
    notifyRoundCompleted,
    finalizeSession,
  } = useVoiceMonitor(config.micEnabled ?? true);

  useEffect(() => {
    if (!hasValidSentence) {
      router.replace("/practice/setup");
    }
  }, [hasValidSentence, router]);

  useEffect(() => {
    if (!hasValidSentence || !user) return;

    finalizingRef.current = false;
    backendSessionIdRef.current = null;

    practiceApi
      .createSession({
        topicId: config.topicId,
        sentenceId: config.sentenceId,
        userSentenceId: config.userSentenceId,
        sentenceText: config.sentenceText,
        initialDurationMs: config.initialDurationMs,
        reductionMs: config.reductionMs,
        minDurationMs: config.minDurationMs,
        maxRounds: config.maxRounds,
        difficulty: config.difficulty,
      })
      .then((session) => {
        backendSessionIdRef.current = session.id;
      })
      .catch(() => {});
  }, [hasValidSentence, user, config]);

  const finalizeAndNavigate = useCallback(
    async (summary: SessionSummary) => {
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      stopSpeaking();

      const voiceMetrics = await finalizeSession();
      setAudioMetrics(voiceMetrics);

      let savedToAccount = false;
      const sessionId = backendSessionIdRef.current;

      if (user && sessionId) {
        try {
          await practiceApi.completeSession(sessionId, {
            completedRounds: summary.completedRounds,
            totalWordsDisplayed: summary.totalWordsDisplayed,
            fastestIntervalMs: summary.fastestIntervalMs,
            totalDurationMs: summary.totalDurationMs,
            status: summary.status,
            rounds: summary.rounds.slice(0, 100),
          });
          savedToAccount = true;
        } catch {
          // Results still display locally
        }
      }

      setLastResult({
        ...summary,
        topicName: config.topicName,
        topicSlug: config.topicSlug,
        savedSessionId: sessionId,
        savedToAccount,
        completedAtIso: new Date().toISOString(),
        voiceCoveragePct: voiceMetrics?.voiceCoveragePct ?? null,
      });

      router.replace("/practice/results");
    },
    [
      finalizeSession,
      setAudioMetrics,
      user,
      config.topicName,
      config.topicSlug,
      setLastResult,
      router,
    ]
  );

  const engineConfig = useMemo(
    () =>
      hasValidSentence
        ? {
            sentence: config.sentenceText,
            initialDurationMs: config.initialDurationMs,
            reductionMs: config.reductionMs,
            minDurationMs: config.minDurationMs,
            maxRounds: config.maxRounds,
            difficulty: config.difficulty,
            chunkSize: config.chunkSize ?? 1,
            roundTransitionMs: 0,
            continuousAtMinDuration: true,
            autoPauseOnHidden: true,
          }
        : null,
    [hasValidSentence, config]
  );

  const { snapshot, togglePause, restart, stop, getEngine } = useSpeedEngine({
    config: engineConfig,
    autoStart: true,
    callbacks: {
      onWordChange: (_word, wordIndex, round, durationMs) => {
        notifyWordDisplayed(round, wordIndex, durationMs);
        metronomeRef.current?.playBeat(wordIndex === 0);

        // Optional Shadowing Round 1: speak full sentence naturally on beat 0 of Round 1
        if (config.shadowingRoundOne && round === 1 && wordIndex === 0) {
          speakText(config.sentenceText, { rate: 0.92 });
        }
      },
      onRoundComplete: (round) => {
        notifyRoundCompleted(round.roundNumber, round.wordDurationMs);
        if (round.roundNumber === 1) {
          stopSpeaking();
        }

        const sessionId = backendSessionIdRef.current;
        const now = Date.now();
        if (
          user &&
          sessionId &&
          round.roundNumber <= 100 &&
          now - lastSyncTimestampRef.current >= 2000
        ) {
          lastSyncTimestampRef.current = now;
          void practiceApi
            .updateSession(sessionId, {
              completedRounds: round.roundNumber,
              rounds: [round],
            })
            .catch(() => {});
        }
      },
      onSessionEnd: (summary) => {
        void finalizeAndNavigate(summary);
      },
    },
  });

  useEffect(() => {
    if (voiceState.status === "active" && snapshot?.phase === "running") {
      notifyWordDisplayed(
        snapshot.currentRound,
        snapshot.currentWordIndex,
        snapshot.currentWordDurationMs
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceState.status]);

  const handleTogglePause = useCallback(() => {
    stopSpeaking();
    togglePause();
  }, [togglePause]);

  const handleRestart = useCallback(() => {
    stopSpeaking();
    resetTracking();
    restart();
  }, [resetTracking, restart]);

  const handleExit = useCallback(() => {
    stopSpeaking();
    const engine = getEngine();
    if (!engine) {
      router.push("/practice/setup");
      return;
    }

    const current = engine.getSnapshot();
    if (current.completedRounds === 0 && current.totalWordsDisplayed <= 1) {
      engine.destroy();
      router.push("/practice/setup");
      return;
    }

    stop();
  }, [getEngine, stop, router]);

  const handleToggleMic = useCallback(() => {
    void toggleMic();
  }, [toggleMic]);

  const handleToggleMetronome = useCallback(() => {
    setMetronomeOn((prev) => {
      const next = !prev;
      metronomeRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const shortcuts = useMemo(
    () => ({
      Space: handleTogglePause,
      r: handleRestart,
      b: handleToggleMetronome,
      m: handleToggleMic,
      Escape: handleExit,
    }),
    [
      handleTogglePause,
      handleRestart,
      handleToggleMetronome,
      handleToggleMic,
      handleExit,
    ]
  );

  useKeyboardShortcuts(shortcuts, { enabled: true, blockScrollKeys: true });

  const blindMaskPct = snapshot
    ? Math.round(
        maskTokenForRound(
          snapshot.currentWord,
          snapshot.currentWordIndex,
          snapshot.currentRound,
          config.blindFadeOutEnabled ?? false
        ).maskRatio * 100
      )
    : 0;

  const playlistProgress =
    playlist.length > 1
      ? {
          current: playlistIndex + 1,
          total: playlist.length,
          title: playlistTitle,
        }
      : null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#09090b] text-zinc-50 select-none overflow-hidden">
      <PracticeHud
        currentRound={snapshot?.currentRound ?? 1}
        currentWordDurationMs={
          snapshot?.currentWordDurationMs ?? config.initialDurationMs
        }
        currentWordIndex={snapshot?.currentWordIndex ?? 0}
        totalWords={snapshot?.totalWords ?? 1}
        difficulty={config.difficulty}
        overallProgress={snapshot?.overallProgress ?? 0}
        isAtMaxSpeed={snapshot?.isAtMaxSpeed ?? false}
        personalBestMs={personalBestMs}
        playlistProgress={playlistProgress}
        blindMaskPct={blindMaskPct}
        onExit={handleExit}
      />

      <WordStage
        snapshot={snapshot}
        voiceState={voiceState}
        ghostPreviewEnabled={config.ghostPreviewEnabled ?? true}
        blindFadeOutEnabled={config.blindFadeOutEnabled ?? false}
        onEnableMic={() => void enableMic()}
      />

      <PracticeControls
        topicName={config.topicName}
        sentenceText={config.sentenceText}
        isPaused={snapshot?.phase === "paused"}
        completedRounds={snapshot?.completedRounds ?? 0}
        voiceState={voiceState}
        metronomeEnabled={metronomeOn}
        onTogglePause={handleTogglePause}
        onRestart={handleRestart}
        onToggleMic={handleToggleMic}
        onToggleMetronome={handleToggleMetronome}
      />
    </div>
  );
}
