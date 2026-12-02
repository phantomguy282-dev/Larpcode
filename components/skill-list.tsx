// language: TypeScript, file: components/skill-list.tsx, target: Next.js 15
// *Grid wrapper that renders empty state when there is nothing to show.*

import type { SkillListRow } from "@/lib/types";
import { SkillCard } from "@/components/skill-card";
import { EmptyState } from "@/components/state-view";

export function SkillList({
  skills,
  emptyTitle = "Nenhuma publicação encontrada",
  emptyDescription,
  emptyActionLabel,
  emptyActionHref,
}: {
  skills: SkillListRow[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  emptyActionHref?: string;
}) {
  if (!skills.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        actionHref={emptyActionHref}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {skills.map((skill) => (
        <SkillCard key={skill.id} skill={skill} />
      ))}
    </div>
  );
}
