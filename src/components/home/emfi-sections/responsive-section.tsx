"use client";

import { useReducedMotion } from "framer-motion";
import { ResearchExecutionHeroMockup, home10ResponsiveSlides, home12ResponsiveSlides, home16ResponsiveSlides, homeDeskResponsiveSlides, homeSettlementResponsiveSlides, homeV5ResponsiveSlides, responsiveHighlightSlides } from "@/components/home-17/research-execution-hero";
import { SectionAction, SectionCopy, SectionFooterBody } from "./outcomes";
import styles from "./sections.module.css";
import { sectionFrame, sectionPad, useWhyActive, useWhyEngaged, useWhyPinned, useWhySplit, useWhyStep, WhyMarker } from "./why-flow";

export function ResponsiveSection({
  cols,
  textOrder,
  highlightSlides = false,
  light = false,
  homeSlides = false,
  omitSecondSlide = false,
  perspectivePhones = false,
  floatingPhones = false,
  trimChrome = false,
  appBar = false,
  home15Trade = false,
  settlementDash = false,
  step,
  body = "Technology that works. People who respond. Clearer workflows with support from people who can help resolve issues.",
  centered = false,
  eyebrow,
  shortWhy = false,
  pairedCue = false,
  hideLabel = false,
  hideAction = false,
  headline,
}: {
  cols: string;
  textOrder: number;
  highlightSlides?: boolean;
  light?: boolean;
  homeSlides?: boolean;
  omitSecondSlide?: boolean;
  perspectivePhones?: boolean;
  floatingPhones?: boolean;
  trimChrome?: boolean;
  appBar?: boolean;
  home15Trade?: boolean;
  settlementDash?: boolean;
  step?: number;
  body?: string;
  centered?: boolean;
  eyebrow?: string;
  shortWhy?: boolean;
  pairedCue?: boolean;
  /** Omit the "02 Responsive." eyebrow. Home keeps it. */
  hideLabel?: boolean;
  /** Omit the Learn More button. Home keeps it. */
  hideAction?: boolean;
  /** Replaces the split headline. Home keeps its own. */
  headline?: string;
}) {
  const marked = step != null;
  const active = useWhyActive(step ?? 0);
  const pinned = useWhyPinned();
  const split = useWhySplit();
  const stepNow = useWhyStep();
  const engaged = useWhyEngaged();
  const showing = pinned && engaged && marked && stepNow === step;
  const reduceMotion = useReducedMotion();
  const home17Mockup = trimChrome || appBar || home15Trade;
  const solidLight = light && (!pinned || split || Boolean(reduceMotion));
  const splitLead = headline ?? "Technology that works.\nPeople who respond.";
  const splitBody =
    "Technology should make the routine easier. Experienced people step in when it does not. EMFI combines both within defined regulatory and risk controls.";

  return (
    <section id="responsive" data-screen-label="04 Responsive" data-why-step={marked ? "" : undefined} style={{ position: "relative", height: pinned ? "100%" : undefined, background: solidLight ? "#e6effb" : light ? "transparent" : "radial-gradient(50% 60% at 100% 50%,rgba(0,201,167,.1),transparent 70%)", zIndex: light ? undefined : 1, color: light ? "#071832" : "#FFFFFF" }}>
      {marked && step && !split ? <WhyMarker n={step} active={active} /> : null}
      <div
        className={[
          light ? styles.lightCopy : "",
          pinned ? (split ? styles.pinStack : home17Mockup ? styles.responsivePin : styles.pinStack) : "",
          pinned && home17Mockup && !split ? styles.responsiveStack : "",
          split ? styles.splitDirect : "",
          split ? styles.whyColumns : "",
        ].filter(Boolean).join(" ") || undefined}
        style={{
          position: "relative",
          zIndex: light ? 2 : undefined,
          maxWidth: split ? 1440 : 1320,
          margin: "0 auto",
          padding: split ? "0 clamp(20px, 4vw, 56px)" : sectionPad(marked, !light, pinned),
          borderTop: pinned ? "none" : light ? "1px solid rgba(7,24,50,.08)" : "1px solid rgba(162,194,253,.16)",
          ...sectionFrame(pinned, centered, cols),
          ...(split ? { alignItems: "flex-start", justifyContent: "flex-start", gap: 0 } : null),
        }}
      >
        <div className={split ? styles.splitDirectCopy : undefined} style={{ position: "relative", minWidth: home17Mockup && pinned && !split ? "auto" : 0, width: split ? "100%" : pinned && !split ? (home17Mockup ? "100%" : "min(100%, 560px)") : undefined, maxWidth: split ? "none" : undefined, flexShrink: home17Mockup && pinned && !split ? 0 : undefined, order: pinned || centered || split ? undefined : textOrder }}>
          <SectionCopy
            title="Responsive."
            index={split && !hideLabel ? "02" : undefined}
            hideTitle={hideLabel}
            eyebrow={eyebrow}
            plainEyebrow={pinned && Boolean(eyebrow)}
            lead={split ? splitLead : undefined}
            body={split ? splitBody : shortWhy && pinned ? undefined : body}
            action={!hideAction && !split && !pinned ? { href: "/why-emfi/responsive-technology", label: "Learn More" } : undefined}
            tone={light ? "light" : "dark"}
            align={split ? "start" : centered || pinned ? "center" : "start"}
          />
          {split && !hideAction ? <SectionAction href="/why-emfi/responsive-technology" label="Learn More" align="start" /> : null}
        </div>
        <div
          className={split ? styles.splitResponsiveRow : undefined}
          style={split ? { width: "100%" } : undefined}
        >
          <div
            className={[
              split
                ? styles.splitResponsiveMedia
                : pinned
                  ? home17Mockup
                    ? styles.responsivePinMedia
                    : styles.pinStackMedia
                  : "",
            ].filter(Boolean).join(" ") || undefined}
            style={{ minWidth: 0, width: split ? undefined : centered && !pinned ? "100%" : undefined, color: "#071832", fontFamily: "var(--font-inter), Inter, Arial, sans-serif" }}
          >
            {!pinned || showing || split ? (
              <ResearchExecutionHeroMockup square={floatingPhones} quietFrame={floatingPhones} trimChrome={trimChrome} appBar={appBar} home15Trade={home15Trade} views={homeSlides ? (home15Trade ? (settlementDash ? homeSettlementResponsiveSlides : homeDeskResponsiveSlides) : floatingPhones ? homeV5ResponsiveSlides : perspectivePhones ? home16ResponsiveSlides : omitSecondSlide ? home12ResponsiveSlides : home10ResponsiveSlides) : highlightSlides ? responsiveHighlightSlides : undefined} />
            ) : null}
          </div>
        </div>
        {pinned && !split && !hideAction ? (
          shortWhy ? (
            <SectionFooterBody body={body} tone={light ? "light" : "dark"} cueHref={pairedCue ? "/why-emfi/responsive-technology" : undefined} />
          ) : (
            <SectionAction href="/why-emfi/responsive-technology" label="Learn More" />
          )
        ) : null}
      </div>
    </section>
  );
}
