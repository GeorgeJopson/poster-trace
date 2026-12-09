"use client";
import { animated } from "@react-spring/web";
import Image from "next/image";
import type { ComponentPropsWithRef, ElementType } from "react";

import DashedButton from "@/components/DashedButton";
import { useHover, useLift, useWobble } from "@/utils/springs";

import styles from "./LiftingDashedButton.module.css";

interface WobblingIconDetails {
  src: string;
  size: number;
  degrees: number;
}

type LiftingDashedButtonProps<T extends ElementType> = {
  as?: T;
  icon?: WobblingIconDetails;
} & Omit<ComponentPropsWithRef<T>, "as" | "style">;

function WobblingIcon({
  icon: { src, size, degrees },
  active,
}: {
  icon: WobblingIconDetails;
  active: boolean;
}) {
  const wobble = useWobble(active, degrees);
  return (
    <animated.span style={wobble} className={styles.icon}>
      <Image src={src} alt="" width={size} height={size} aria-hidden />
    </animated.span>
  );
}

/**
 * A DashedButton that lifts while hovered or focused, with an optional
 * decorative icon before its label that wobbles round by `degrees`. A button
 * by default; pass an animated element as `as`, such as AnimatedLink. Other
 * props go to the button itself.
 */
export default function LiftingDashedButton<
  T extends ElementType = typeof animated.button,
>({ as, icon, children, ...props }: LiftingDashedButtonProps<T>) {
  const [active, handlers] = useHover();
  const lift = useLift(active);
  const Component: ElementType = as ?? animated.button;

  return (
    <div className={styles.hoverArea} {...handlers}>
      <DashedButton as={Component} style={lift} {...props}>
        {icon && <WobblingIcon icon={icon} active={active} />}
        {children}
      </DashedButton>
    </div>
  );
}
