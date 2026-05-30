"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { registerGsapPlugins, ScrollTrigger } from "@/lib/landing/gsapSetup";

export default function SmoothScrollProvider({ children, enabled = true }) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    registerGsapPlugins();

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
    });

    lenis.on("scroll", ScrollTrigger.update);

    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      ScrollTrigger.refresh();
    };
  }, [enabled]);

  return children;
}
