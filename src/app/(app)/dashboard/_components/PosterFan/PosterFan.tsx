"use client";

import { animated, to, useSprings } from "@react-spring/web";

import type { CampaignDto } from "@application/dto/CampaignDto";
import AnimatedLink from "@/components/AnimatedLink";
import DashedButton from "@/components/DashedButton";
import DesignPreview from "@/components/DesignPreview";
import { routeNames } from "@/routeNames";
import { SMOOTH, useHover } from "@/utils/springs";
import usePrefersReducedMotion from "@/utils/usePrefersReducedMotion";

import styles from "./PosterFan.module.css";

/** Each slot's tilt at rest, and how much further it tilts when spread. */
const REST = [-8, 2, 10, 14];
const SPREAD = [-6, 0, 6];
/** The "+" poster always tips outwards when spread, wherever it lands. */
const PLUS_SPREAD = 6;
/** How far the "+" poster lifts when it's hovered itself. */
const PLUS_LIFT = -6;

interface PosterFanProps {
  campaign: CampaignDto;
  /** The scan URL the previews' QR codes encode. */
  sampleScanUrl: string;
  /** True while the card is hovered or focused. */
  spread: boolean;
}

/**
 * Up to three of a campaign's poster designs, fanned out, ending in a dashed
 * "+" poster that links to the campaign page.
 */
export default function PosterFan({
  campaign,
  sampleScanUrl,
  spread,
}: PosterFanProps) {
  const designs = campaign.posterDesigns.slice(0, 3);
  const plusIndex = designs.length;

  const prefersReducedMotion = usePrefersReducedMotion();
  const [plusActive, plusHandlers] = useHover();

  const [springs] = useSprings(
    plusIndex + 1,
    (i) => ({
      rotate:
        REST[i] +
        (spread ? (i === plusIndex && i > 0 ? PLUS_SPREAD : SPREAD[i]) : 0),
      y: i === plusIndex && plusActive ? PLUS_LIFT : 0,
      config: SMOOTH,
      immediate: prefersReducedMotion,
    }),
    [spread, plusActive, prefersReducedMotion],
  );

  /** The lift and tilt as one transform: translate, then rotate. */
  function itemStyle(i: number) {
    const { rotate, y } = springs[i];
    return {
      transform: to(
        [y, rotate],
        (dy, r) => `translateY(${dy}px) rotate(${r}deg)`,
      ),
    };
  }

  return (
    <div className={styles.fan}>
      {designs.map((design, i) => (
        <div key={design.id} className={styles.slot}>
          <animated.div style={itemStyle(i)} className={styles.item}>
            <DesignPreview
              width={56}
              height={79}
              posterDesign={design}
              scanUrl={sampleScanUrl}
              aria-label={campaign.name}
            />
          </animated.div>
        </div>
      ))}
      <div className={styles.slot} {...plusHandlers}>
        <DashedButton
          as={AnimatedLink}
          href={routeNames.campaign(campaign.id)}
          style={itemStyle(plusIndex)}
          className={`${styles.item} ${styles.addPoster}`}
          aria-label={`Add a poster design to ${campaign.name}`}
          title="Add a poster design"
        >
          +
        </DashedButton>
      </div>
    </div>
  );
}
