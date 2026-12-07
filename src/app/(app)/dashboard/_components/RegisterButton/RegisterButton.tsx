"use client";

import AnimatedLink from "@/components/AnimatedLink";
import LiftingDashedButton from "@/components/LiftingDashedButton";
import { icons } from "@/imageDetails";
import { routeNames } from "@/routeNames";

import styles from "./RegisterButton.module.css";

export default function RegisterButton() {
  return (
    <LiftingDashedButton
      as={AnimatedLink}
      href={routeNames.register}
      icon={{ src: icons.camera.src, size: 40, degrees: -12 }}
      className={styles.register}
    >
      <span className={styles.registerText}>Register a poster</span>
    </LiftingDashedButton>
  );
}
