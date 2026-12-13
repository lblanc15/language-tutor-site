"use client";

import { useActiveSection } from "@/app/hooks/useActiveSection";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { SITE_SECTION_IDS } from "./nav-items";

const HEADER_OFFSET = 100;

export const NavigationItems = () => {
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasAnimated = useRef(false);
  const { active, scrollToSection } = useActiveSection(SITE_SECTION_IDS, { offset: HEADER_OFFSET });

  useEffect(() => {
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const fontWeight = i === active ? 700 : 400;
      if (hasAnimated.current) {
        gsap.to(el, { fontWeight, duration: 0.18, overwrite: "auto" });
      } else {
        gsap.set(el, { fontWeight });
      }
    });
    hasAnimated.current = true;
  }, [active]);

  return (
    <ul className="flex gap-8 font-body">
      {SITE_SECTION_IDS.map((label, i) => (
        <li key={label}>
          <button
            type="button"
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            onClick={() => scrollToSection(i)}
            className={`cursor-pointer text-xs select-none ${active === i ? "font-bold" : ""}`}
            aria-current={active === i ? "page" : undefined}
          >
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
};
