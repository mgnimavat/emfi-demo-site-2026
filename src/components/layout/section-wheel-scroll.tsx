"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getBasePath } from "@/lib/i18n/routing";
import {
  createSectionWheelHandler,
  getMainPageSections,
  type SectionWheelLock,
} from "@/lib/section-wheel-scroll";

/** Marketing pages that should share the home one-wheel-per-section snap. Home is handled by WhyFlow. */
const SECTION_SCROLL_BASE_PATHS = new Set([
  "/services",
  "/services/research-execution",
  "/services/settlement-custody",
  "/services/wealth-asset-management",
  "/why-emfi",
  "/why-emfi/direct-access",
  "/why-emfi/responsive-technology",
  "/why-emfi/dependable-operations",
  "/contact",
]);

function usesSectionWheelScroll(pathname: string): boolean {
  const normalized = pathname.replace(/\/$/, "") || "/";
  if (SECTION_SCROLL_BASE_PATHS.has(normalized)) return true;
  // Locale homes are not in this set; localized about/contact/services resolve via getBasePath.
  const base = getBasePath(normalized);
  return SECTION_SCROLL_BASE_PATHS.has(base);
}

export function SectionWheelScroll() {
  const pathname = usePathname();
  const lockRef = useRef<SectionWheelLock>({ coolUntil: 0 });

  useEffect(() => {
    if (!usesSectionWheelScroll(pathname)) return;

    const onWheel = createSectionWheelHandler(getMainPageSections, lockRef.current);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [pathname]);

  return null;
}
