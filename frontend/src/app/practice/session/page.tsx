"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import type { SessionSummary } from "@/lib/speed-engine";
import { practiceApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import { useSpeedEngine } from "@/hooks/useSpeedEngine";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useScrollLock } from "@/hooks/useScrollLock";
import { PracticeHud } from "@/components/practice/PracticeHud";
import { WordStage } from "@/components/practice/WordStage";
import { PracticeControls } from "@/components/practice/PracticeControls";

export default function ActivePracticePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { config, setLastResult } = usePracticeStore();

  const backendSessionIdRef = useRef<string | null>(null);
  const finalizingRef = useRef(false);
  const lastSyncTimestampRef = useRef(0);

  useScrollLock(true);

  const hasValidSentence = Boolean(
    config.sentenceText && config.sentenceText.trim().length >= 2
  );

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
            // Persist up to 100 detailed round snapshots while keeping full totals accurate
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
      });

      router.replace("/practice/results");
    },
    [user, config.topicName, config.topicSlug, setLastResult, router]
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
      onRoundComplete: (round) => {
        const sessionId = backendSessionIdRef.current;
        const now = Date.now();
        // Throttle mid-session DB syncs to avoid flooding API during ultra-fast 1ms loops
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

  const handleExit = useCallback(() => {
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

  const shortcuts = useMemo(
    () => ({
      Space: togglePause,
      r: restart,
      Escape: handleExit,
    }),
    [togglePause, restart, handleExit]
  );

  useKeyboardShortcuts(shortcuts, { enabled: true, blockScrollKeys: true });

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
        onExit={handleExit}
      />

      <WordStage snapshot={snapshot} />

      <PracticeControls
        topicName={config.topicName}
        sentenceText={config.sentenceText}
        isPaused={snapshot?.phase === "paused"}
        completedRounds={snapshot?.completedRounds ?? 0}
        onTogglePause={togglePause}
        onRestart={restart}
      />
    </div>
  );
}
