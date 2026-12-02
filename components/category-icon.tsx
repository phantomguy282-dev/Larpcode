import {
  Bot,
  Braces,
  Code2,
  FileText,
  FlaskConical,
  KeyRound,
  Settings2,
  Sparkles,
  Terminal,
  Workflow,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  bot: Bot,
  braces: Braces,
  "code-2": Code2,
  "file-text": FileText,
  "flask-conical": FlaskConical,
  "key-round": KeyRound,
  "settings-2": Settings2,
  sparkles: Sparkles,
  terminal: Terminal,
  workflow: Workflow,
};

export function CategoryIcon({
  name,
  className,
  size = 18,
}: {
  name?: string | null;
  className?: string;
  size?: number;
}) {
  const Icon = (name && ICONS[name.toLowerCase()]) || null;
  if (!Icon) return <span aria-hidden className={className}>◆</span>;
  return <Icon size={size} className={className} aria-hidden />;
}