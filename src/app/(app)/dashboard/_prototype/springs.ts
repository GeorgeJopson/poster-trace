"use client";
// PROTOTYPE — spring-physics hover helpers shared by the dashboard's cards
// and dashed buttons. Springs follow the pointer smoothly and pick up from
// wherever they are if the hover flips mid-move, so nothing snaps or jitters.
import { useSpring } from "@react-spring/web";
import { useMemo, useState } from "react";

import usePrefersReducedMotion from "@/utils/usePrefersReducedMotion";

/** Settles quickly with little overshoot: for lifts and the poster fan. */
export const SMOOTH = { tension: 320, friction: 24 };
/** Bouncier, for icons that wobble on hover (as useHoverRotation). */
export const WOBBLY = { tension: 300, friction: 10 };

/**
 * True while the element is hovered or has focus inside it. Spread the
 * handlers onto an element that doesn't move, so a lift can't slide it out
 * from under the pointer and flicker the hover.
 */
export function useHover() {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const handlers = useMemo(
    () => ({
      onPointerEnter: () => setHovered(true),
      onPointerLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    }),
    [],
  );
  return [hovered || focused, handlers] as const;
}

/** A `style` that lifts the element `by` pixels while `active`. */
export function useLift(active: boolean, by = -3) {
  const reduced = usePrefersReducedMotion();
  const { y } = useSpring({
    y: active ? by : 0,
    config: SMOOTH,
    immediate: reduced,
  });
  return { transform: y.to((n) => `translateY(${n}px)`) };
}

/** A `style` that wobbles the element round to `degrees` while `active`. */
export function useWobble(active: boolean, degrees: number) {
  const reduced = usePrefersReducedMotion();
  const { r } = useSpring({
    r: active ? degrees : 0,
    config: WOBBLY,
    immediate: reduced,
  });
  return { transform: r.to((n) => `rotate(${n}deg)`) };
}
