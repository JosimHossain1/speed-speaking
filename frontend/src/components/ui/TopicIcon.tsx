import React from "react";
import {
  Briefcase,
  Compass,
  Cpu,
  GraduationCap,
  HeartPulse,
  MessageSquare,
  Mic,
  Sparkles,
  Sun,
  Users,
  BookOpen,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sun,
  MessageSquare,
  Briefcase,
  GraduationCap,
  Cpu,
  Compass,
  HeartPulse,
  Sparkles,
  Users,
  Mic,
};

export function TopicIcon({
  name,
  className = "h-5 w-5",
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || BookOpen;
  return <Icon className={className} />;
}
