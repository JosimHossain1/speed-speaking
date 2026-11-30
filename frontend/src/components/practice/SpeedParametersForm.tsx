"use client";

import React from "react";
import { Input } from "@/components/ui/Input";

export interface SpeedParametersValues {
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
}

export function SpeedParametersForm({
  values,
  onChange,
}: {
  values: SpeedParametersValues;
  onChange: (next: Partial<SpeedParametersValues>) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <Input
        label="Initial duration (ms)"
        type="number"
        min={300}
        max={10000}
        step={50}
        value={values.initialDurationMs}
        onChange={(e) => onChange({ initialDurationMs: Number(e.target.value) })}
      />
      <Input
        label="Reduction / round (ms)"
        type="number"
        min={0}
        max={1000}
        step={10}
        value={values.reductionMs}
        onChange={(e) => onChange({ reductionMs: Number(e.target.value) })}
      />
      <Input
        label="Minimum duration (ms)"
        type="number"
        min={150}
        max={5000}
        step={50}
        value={values.minDurationMs}
        onChange={(e) => onChange({ minDurationMs: Number(e.target.value) })}
      />
      <Input
        label="Maximum rounds"
        type="number"
        min={1}
        max={100}
        step={1}
        value={values.maxRounds}
        onChange={(e) => onChange({ maxRounds: Number(e.target.value) })}
      />
    </div>
  );
}
