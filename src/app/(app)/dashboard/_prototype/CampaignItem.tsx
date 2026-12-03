"use client";
// PROTOTYPE — one campaign card: a fan of poster previews ending in a dashed
// "+" poster, then the name, web address and actions. The fan spreads on
// hover with spring physics (springs.ts).
import { animated, to, useSprings } from "@react-spring/web";
import Link from "next/link";

import type { CampaignDto } from "@application/dto/CampaignDto";
import DesignPreview from "@/components/DesignPreview";
import { routeNames } from "@/routeNames";
import usePrefersReducedMotion from "@/utils/usePrefersReducedMotion";

import EditCampaignDialog from "../campaign/[campaignId]/_components/EditCampaignDialog/EditCampaignDialog";
import dashed from "./DashedButton.module.css";
import { SMOOTH, useHover } from "./springs";
import styles from "./VariantE.module.css";

const AnimatedLink = animated(Link);

/** Each slot's tilt at rest, and how much further it tilts on hover. */
const REST = [-8, 2, 10, 14];
const SPREAD = [-6, 0, 6];
/** The "+" poster always tips outwards on hover, wherever it lands. */
const PLUS_SPREAD = 6;

export default function CampaignItem({
  campaign,
  sampleScanUrl,
}: {
  campaign: CampaignDto;
  sampleScanUrl: string;
}) {
  const designs = campaign.posterDesigns.slice(0, 3);
  const hasDesigns = designs.length > 0;
  const plusIndex = designs.length;

  const reduced = usePrefersReducedMotion();
  const [cardActive, cardHandlers] = useHover();
  const [plusActive, plusHandlers] = useHover();

  const [springs] = useSprings(
    plusIndex + 1,
    (i) => ({
      rotate:
        REST[i] +
        (cardActive ? (i === plusIndex && i > 0 ? PLUS_SPREAD : SPREAD[i]) : 0),
      y: i === plusIndex && plusActive ? -6 : 0,
      config: SMOOTH,
      immediate: reduced,
    }),
    [cardActive, plusActive, reduced],
  );

  function fanStyle(i: number) {
    const { rotate, y } = springs[i];
    return {
      transform: to(
        [y, rotate],
        (dy, r) => `translateY(${dy}px) rotate(${r}deg)`,
      ),
    };
  }

  return (
    <li className={`${styles.card} ${styles.campaign}`} {...cardHandlers}>
      <div className={styles.fan}>
        {designs.map((design, i) => (
          <div key={design.id} className={styles.fanSlot}>
            <animated.div style={fanStyle(i)} className={styles.fanItem}>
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
        {/* The slot stays still while the "+" poster lifts inside it, so the
            hover can't flicker at its edge. */}
        <div className={styles.fanSlot} {...plusHandlers}>
          <AnimatedLink
            href={routeNames.campaign(campaign.id)}
            style={fanStyle(plusIndex)}
            className={`${styles.fanItem} ${styles.addThumb} ${dashed.dashed}`}
            aria-label={`Add a poster design to ${campaign.name}`}
            title="Add a poster design"
          >
            +
          </AnimatedLink>
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.nameRow}>
          <h3 className={styles.nameHeading}>
            <Link
              href={routeNames.campaign(campaign.id)}
              className={styles.name}
              title={campaign.name}
            >
              {campaign.name}
            </Link>
          </h3>
          <EditCampaignDialog campaign={campaign} />
        </div>
        <p className={styles.target}>{campaign.target}</p>

        <nav className={styles.actions} aria-label={`${campaign.name} actions`}>
          <Link
            href={routeNames.campaign(campaign.id)}
            className={styles.action}
          >
            Add design
          </Link>
          {hasDesigns ? (
            <>
              <Link
                href={routeNames.campaign(campaign.id)}
                className={styles.action}
              >
                Make posters
              </Link>
              <Link href={routeNames.register} className={styles.action}>
                Register
              </Link>
              <Link
                href={routeNames.campaignAnalytics(campaign.id)}
                className={styles.action}
              >
                Analytics
              </Link>
            </>
          ) : (
            <>
              <span
                className={styles.actionDisabled}
                title="Add a poster design first"
              >
                Make posters
              </span>
              <span
                className={styles.actionDisabled}
                title="Make some posters first"
              >
                Register
              </span>
              <span
                className={styles.actionDisabled}
                title="No posters to scan yet"
              >
                Analytics
              </span>
            </>
          )}
        </nav>
      </div>
    </li>
  );
}
