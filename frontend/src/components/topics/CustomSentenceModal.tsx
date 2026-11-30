"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Select, Textarea } from "@/components/ui/FormFields";
import { FilterPills } from "@/components/ui/FilterPills";
import { sentencesApi } from "@/lib/api/services";
import { ApiError } from "@/lib/api/client";
import type { Difficulty, Topic } from "@/types";

const DIFFICULTY_PILLS: Array<{ value: Difficulty; label: string }> = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

export function CustomSentenceModal({
  open,
  onClose,
  topics,
  defaultTopicId,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  topics: Topic[];
  defaultTopicId?: string;
  onCreated: () => Promise<void> | void;
}) {
  const [topicId, setTopicId] = useState(defaultTopicId ?? "");
  const [text, setText] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("INTERMEDIATE");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultTopicId) {
      setTopicId(defaultTopicId);
    } else if (!topicId && topics.length > 0) {
      setTopicId(topics[0].id);
    }
  }, [defaultTopicId, topics, topicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!topicId || text.trim().length < 5) {
      setError("Please select a topic and enter a complete sentence.");
      return;
    }

    setSaving(true);
    try {
      await sentencesApi.create({
        topicId,
        text: text.trim(),
        difficulty,
      });
      setText("");
      onClose();
      await onCreated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to save custom sentence."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a custom sentence"
      description="Save a sentence you want to rehearse aloud for meetings, presentations, or everyday conversations."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <Select
          label="Topic"
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
        >
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Difficulty
          </span>
          <FilterPills
            options={DIFFICULTY_PILLS}
            value={difficulty}
            onChange={setDifficulty}
          />
        </div>

        <Textarea
          label="Sentence text"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g., Let me walk you through the main takeaway from our research."
          required
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            Save Sentence
          </Button>
        </div>
      </form>
    </Modal>
  );
}
