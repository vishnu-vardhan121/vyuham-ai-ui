"use client";

import { useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import ContinuousStory from "@/components/landing/ContinuousStory";
import FinalCTA from "@/components/landing/FinalCTA";
import HeroScene from "@/components/landing/HeroScene";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import SmoothScrollProvider from "@/components/landing/SmoothScrollProvider";
import StrategyBackground from "@/components/landing/StrategyBackground";
import StrategyOrb from "@/components/landing/StrategyOrb";
import { useLandingAnimations } from "@/components/landing/useLandingAnimations";
import "@/components/landing/landing.css";

export default function LandingExperience() {
  const rootRef = useRef(null);
  const pathRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState("hero");
  const smoothScrollEnabled = !reducedMotion;

  useLandingAnimations({
    rootRef,
    pathRef,
    reducedMotion,
    onPhaseChange: setPhase,
    smoothScrollEnabled,
  });

  return (
    <div
      ref={rootRef}
      className={`vy-landing relative overflow-x-hidden ${reducedMotion ? "vy-reduced-motion" : ""}`}
    >
      <SmoothScrollProvider enabled={smoothScrollEnabled}>
        <StrategyBackground pathRef={pathRef} />

        {/* Decorative orb — does not shrink content column */}
        <div className="vy-orb-backdrop" aria-hidden>
          <StrategyOrb phase={phase} size="backdrop" />
        </div>

        <Navbar />

        <main className="vy-landing-main relative z-10">
          <HeroScene />
          <ContinuousStory />
          <FinalCTA />
        </main>

        <footer className="relative z-10 border-t border-[var(--border)]">
          <Footer />
        </footer>
      </SmoothScrollProvider>
    </div>
  );
}
