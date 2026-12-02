// language: TypeScript, file: components/avatar.tsx, target: Next.js 15
// *Server component. Avatar paths are local (/avatars/...), so next/image runs unoptimized
//  and the fallback is a plain initial — no extra request, no layout shift.*

import Image from "next/image";
import { cn, initials } from "@/lib/utils";

const SIZES = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
} as const;

export type AvatarSize = keyof typeof SIZES;

export function Avatar({
  src,
  name,
  size = "md",
  className,
  ring = false,
}: {
  src?: string | null;
  name?: string | null;
  size?: AvatarSize;
  className?: string;
  ring?: boolean;
}) {
  const box = cn(
    "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-ink-800 font-mono font-semibold text-zinc-300 select-none",
    ring && "ring-2 ring-white/40 ring-offset-2 ring-offset-ink-950",
    SIZES[size],
    className,
  );

  if (src) {
    return (
      <span className={box}>
        <Image
          src={src}
          alt={name ? `Avatar de ${name}` : "Avatar"}
          width={96}
          height={96}
          unoptimized
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  return (
    <span className={box} aria-hidden>
      {initials(name)}
    </span>
  );
}
