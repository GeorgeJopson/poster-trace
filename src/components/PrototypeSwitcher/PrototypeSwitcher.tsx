"use client";

// PROTOTYPE: throwaway switcher for ?variant= UI prototypes. Not for main.
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import styles from "./PrototypeSwitcher.module.css";

type PrototypeSwitcherProps = {
  variants: { key: string; name: string }[];
  current: string;
};

export default function PrototypeSwitcher({
  variants,
  current,
}: PrototypeSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const index = Math.max(
    0,
    variants.findIndex((variant) => variant.key === current),
  );

  function go(step: number) {
    const next = variants[(index + step + variants.length) % variants.length];
    router.replace(`${pathname}?variant=${next.key}`, { scroll: false });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable]") ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  const variant = variants[index];
  return (
    <div className={styles.bar} role="toolbar" aria-label="Prototype variants">
      <button type="button" onClick={() => go(-1)} aria-label="Previous">
        ←
      </button>
      <span className={styles.label}>
        {variant.key} ({variant.name})
      </span>
      <button type="button" onClick={() => go(1)} aria-label="Next">
        →
      </button>
    </div>
  );
}
