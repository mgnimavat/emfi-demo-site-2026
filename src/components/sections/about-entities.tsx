"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { AboutCopy } from "@/lib/i18n";
import styles from "./about-entities.module.css";

type Point = { x: number; y: number };
type ConnectorPath = { d: string; end: Point };

const ease = [0.22, 1, 0.36, 1] as const;

function badgeTone(badge: string) {
  const key = badge.trim().toLowerCase();
  if (key.includes("hold")) return "holding";
  if (key.includes("fca")) return "fca";
  if (key.includes("dfsa")) return "dfsa";
  if (key.includes("cima") || key.includes("eima") || key.includes("fund")) return "fund";
  return "default";
}

function flatBranch(from: Point, to: Point, midY: number) {
  return `M ${from.x} ${from.y} L ${from.x} ${midY} L ${to.x} ${midY} L ${to.x} ${to.y}`;
}

type StandaloneEntity = AboutCopy["entities"]["standalone"][number];

// Entities outside the group structure: shown in the top row, styled like the holding card, no connectors.
const StandaloneCard = ({ entity, delay, show, reduceMotion }: {
  entity: StandaloneEntity; delay: number; show: boolean; reduceMotion: boolean | null;
}) => (
  <motion.article
    className={`${styles.holding} ${styles.standalone}`}
    initial={reduceMotion ? false : { opacity: 0 }}
    animate={show ? { opacity: 1 } : { opacity: 0 }}
    transition={{ duration: 0.34, delay, ease }}
  >
    <div className={styles.holdingGlow} aria-hidden="true" />
    <span className={`${styles.badge} ${styles.badgeHolding}`}>{entity.badge}</span>
    <p className={styles.jurisdiction}>{entity.jurisdiction}</p>
    <h3 className={styles.name}>{entity.name}</h3>
    <p className={styles.role}>{entity.role}</p>
    <p className={styles.meta}>{entity.meta}</p>
  </motion.article>
);

// Group structure diagram: holding company → operating entities with connector paths.
export const AboutEntities = ({ copy }: { copy: AboutCopy }) => {
  const section = copy.entities;
  const reduceMotion = useReducedMotion();
  const diagramRef = useRef<HTMLDivElement>(null);
  const holdingRef = useRef<HTMLElement>(null);
  const childRefs = useRef<(HTMLElement | null)[]>([]);
  const inView = useInView(diagramRef, { once: true, amount: 0.25 });
  const [paths, setPaths] = useState<ConnectorPath[]>([]);
  const [vertical, setVertical] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const sync = () => setVertical(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    const diagram = diagramRef.current;
    const holding = holdingRef.current;
    if (!diagram || !holding) return;

    const measure = () => {
      const root = diagram.getBoundingClientRect();
      const parent = holding.getBoundingClientRect();

      const ends: Point[] = [];
      childRefs.current.forEach((node) => {
        if (!node) return;
        const child = node.getBoundingClientRect();
        ends.push({
          x: vertical ? child.left - root.left + 18 : child.left + child.width / 2 - root.left,
          y: child.top - root.top + 2,
        });
      });

      if (!ends.length) {
        setPaths([]);
        return;
      }

      // Tuck under the card edge so the stroke stays visually joined (card sits above the SVG).
      // Horizontal layout: the stem drops from the middle of the operating entities, so the
      // branch always meets the centre of the pair of cards.
      const startX = vertical
        ? parent.left + parent.width / 2 - root.left
        : (Math.min(...ends.map((end) => end.x)) + Math.max(...ends.map((end) => end.x))) / 2;
      const start: Point = {
        x: startX,
        y: parent.bottom - root.top - 2,
      };

      const midY = start.y + Math.max(vertical ? 28 : 36, (Math.min(...ends.map((end) => end.y)) - start.y) * 0.5);

      setPaths(
        ends.map((end) => ({
          end,
          d: flatBranch(start, end, midY),
        })),
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(diagram);
    observer.observe(holding);
    childRefs.current.forEach((node) => node && observer.observe(node));
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [section.children, vertical]);

  const showMotion = Boolean(inView && !reduceMotion);

  return (
    <section id="structure" className={styles.section} aria-labelledby="about-entities-heading">
      <div className={styles.container}>
        <div className={styles.intro}>
          <motion.h2
            id="about-entities-heading"
            className={styles.title}
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.34, ease }}
          >
            {section.title.map((line, index) => (
              <span key={line} className={styles.titleLine}>
                {line}
                {index === section.title.length - 1 ? "." : null}
              </span>
            ))}
          </motion.h2>
          <motion.p
            className={styles.lead}
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.34, delay: reduceMotion ? 0 : 0.05, ease }}
          >
            {section.body.split("\n").map((line) => (
              <span key={line} className={styles.leadLine}>{line}</span>
            ))}
          </motion.p>
        </div>

        <div
          ref={diagramRef}
          className={styles.diagram}
          data-vertical={vertical || undefined}
        >
          <svg className={styles.connectors} aria-hidden="true">
            {paths.map((path, index) => (
              <motion.path
                key={`${index}-${path.d}`}
                d={path.d}
                className={styles.connector}
                fill="none"
                stroke="#071932"
                strokeWidth={1.4}
                initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
                animate={
                  showMotion || reduceMotion
                    ? { pathLength: 1, opacity: 1 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={{
                  pathLength: { duration: 0.42, delay: reduceMotion ? 0 : 0.1 + index * 0.045, ease },
                  opacity: { duration: 0.28, ease },
                }}
              />
            ))}
          </svg>

          <div className={styles.topRow}>
            <StandaloneCard entity={section.standalone[0]} delay={reduceMotion ? 0 : 0.1}
              show={Boolean(showMotion || reduceMotion)} reduceMotion={reduceMotion} />
            <motion.article
              ref={holdingRef}
              className={styles.holding}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={showMotion || reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: 0.34, delay: reduceMotion ? 0 : 0.02, ease }}
            >
              <div className={styles.holdingGlow} aria-hidden="true" />
              <span className={`${styles.badge} ${styles.badgeHolding}`}>{section.holding.badge}</span>
              <p className={styles.jurisdiction}>{section.holding.jurisdiction}</p>
              <h3 className={styles.name}>{section.holding.name}</h3>
              <p className={styles.role}>{section.holding.role}</p>
              <p className={styles.meta}>{section.holding.meta}</p>
            </motion.article>

            <StandaloneCard entity={section.standalone[1]} delay={reduceMotion ? 0 : 0.1}
              show={Boolean(showMotion || reduceMotion)} reduceMotion={reduceMotion} />
          </div>

          <div className={styles.children} role="list">
            {section.children.map((entity, index) => {
              const tone = badgeTone(entity.badge);
              return (
                <motion.article
                  key={entity.name}
                  role="listitem"
                  ref={(node) => {
                    childRefs.current[index] = node;
                  }}
                  className={styles.child}
                  data-tone={tone}
                  tabIndex={0}
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={showMotion || reduceMotion ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: 0.34, delay: reduceMotion ? 0 : 0.24 + index * 0.06, ease }}
                >
                  <div className={styles.childTop}>
                    <p className={styles.jurisdiction}>{entity.jurisdiction}</p>
                    <span
                      className={[
                        styles.badge,
                        tone === "fca" ? styles.badgeFca : "",
                        tone === "dfsa" ? styles.badgeDfsa : "",
                        tone === "fund" ? styles.badgeFund : "",
                      ].filter(Boolean).join(" ")}
                    >
                      {entity.badge}
                    </span>
                  </div>
                  <h3 className={styles.name}>{entity.name}</h3>
                  <p className={styles.role}>{entity.role}</p>
                  <p className={styles.meta}>{entity.meta}</p>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
