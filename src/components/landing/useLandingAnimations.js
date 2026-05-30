"use client";

import { useEffect } from "react";
import { gsap, registerGsapPlugins, ScrollTrigger } from "@/lib/landing/gsapSetup";

const LISTENING_TEXT =
  "I built dashboards with React and integrated APIs for real-time student tracking...";

const MOCK_TEXT =
  "I am a full-stack developer focused on building reliable products with clear communication.";

export function useLandingAnimations({
  rootRef,
  pathRef,
  reducedMotion,
  onPhaseChange,
  smoothScrollEnabled,
}) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    registerGsapPlugins();

    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const pinEnabled = !reducedMotion && !isMobile;

    if (reducedMotion) {
      gsap.set(root.querySelectorAll("[data-scene-content], [data-hero-badge], [data-hero-sub], [data-hero-cta], [data-hero-line]"), {
        opacity: 1,
        y: 0,
      });
      gsap.set(root.querySelectorAll(".vy-headline-line"), { y: 0 });
      if (pathRef.current) {
        gsap.set(pathRef.current, { strokeDashoffset: 0 });
      }
      return undefined;
    }

    const ctx = gsap.context(() => {
      // Hero timeline
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });

      heroTl
        .fromTo(
          "[data-scanner-line]",
          { opacity: 0, y: -20 },
          { opacity: 1, y: 0, duration: 0.6 },
        )
        .to("[data-scanner-line]", {
          y: 120,
          opacity: 0,
          duration: 1.2,
          ease: "power2.inOut",
        })
        .fromTo(
          "[data-hero-badge]",
          { opacity: 0, x: -24 },
          { opacity: 1, x: 0, duration: 0.5 },
          "-=0.8",
        )
        .to(
          "[data-hero-line]",
          { y: 0, duration: 0.7, stagger: 0.12 },
          "-=0.4",
        )
        .fromTo(
          "[data-hero-sub]",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.5 },
          "-=0.3",
        )
        .fromTo(
          "[data-hero-cta]",
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.5 },
          "-=0.2",
        )
        .fromTo(
          "[data-score-card]",
          { opacity: 0, y: 24, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.08 },
          "-=0.3",
        );

      // Global route path draw
      if (pathRef.current) {
        const pathEl = pathRef.current;
        const pathLen = pathEl.getTotalLength();
        gsap.set(pathEl, {
          strokeDasharray: pathLen,
          strokeDashoffset: pathLen,
        });
        gsap.to(pathEl, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2,
          },
        });
      }

      // Ambient node drift
      gsap.to("[data-bg-node]", {
        y: () => gsap.utils.random(-10, 10),
        x: () => gsap.utils.random(-6, 6),
        opacity: () => gsap.utils.random(0.2, 0.65),
        duration: () => gsap.utils.random(4, 8),
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.05,
      });

      // Scene content reveals
      root.querySelectorAll("[data-scene]").forEach((section) => {
        const phase = section.getAttribute("data-phase");
        const content = section.querySelector("[data-scene-content]");

        ScrollTrigger.create({
          trigger: section,
          start: "top 70%",
          end: "bottom 30%",
          onEnter: () => onPhaseChange?.(phase),
          onEnterBack: () => onPhaseChange?.(phase),
        });

        if (content) {
          gsap.fromTo(
            content,
            { opacity: 0, y: 48 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: "power3.out",
              scrollTrigger: {
                trigger: section,
                start: "top 75%",
                toggleActions: "play none none reverse",
              },
            },
          );
        }
      });

      // Strategy map
      gsap.fromTo(
        "[data-strategy-map]",
        { opacity: 0, scale: 0.92 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.8,
          scrollTrigger: { trigger: "[data-scene='strategy']", start: "top 60%" },
        },
      );
      gsap.to("[data-clean-path]", {
        strokeDashoffset: 0,
        duration: 1.4,
        ease: "power2.inOut",
        scrollTrigger: { trigger: "[data-scene='strategy']", start: "top 55%" },
      });
      gsap.to("[data-map-node]", {
        opacity: 1,
        stagger: 0.15,
        duration: 0.3,
        scrollTrigger: { trigger: "[data-scene='strategy']", start: "top 50%" },
      });

      // Problem scene
      gsap.fromTo(
        "[data-transcript-weak]",
        { opacity: 0, x: 20 },
        {
          opacity: 1,
          x: 0,
          duration: 0.6,
          scrollTrigger: { trigger: "[data-scene='problem']", start: "top 65%" },
        },
      );
      gsap.to("[data-transcript-weak]", {
        x: 2,
        duration: 0.08,
        repeat: 5,
        yoyo: true,
        ease: "none",
        scrollTrigger: { trigger: "[data-scene='problem']", start: "top 52%", once: true },
      });
      gsap.fromTo(
        "[data-problem-tag]",
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.35,
          scrollTrigger: { trigger: "[data-scene='problem']", start: "top 60%" },
        },
      );

      // Listening — pin + typing
      const listeningSection = root.querySelector("[data-scene='listening']");
      if (listeningSection && pinEnabled) {
        const listenTl = gsap.timeline({
          scrollTrigger: {
            trigger: listeningSection,
            start: "top top",
            end: "+=120%",
            pin: true,
            scrub: 0.8,
          },
        });
        listenTl.fromTo(
          "[data-listening-panel]",
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 0.4 },
        );
        listenTl.fromTo(
          "[data-status-chip]",
          { opacity: 0, scale: 0.9 },
          { opacity: 1, scale: 1, stagger: 0.2, duration: 0.3 },
          0.2,
        );

        const typingEl = root.querySelector("[data-typing-transcript]");
        if (typingEl) {
          ScrollTrigger.create({
            trigger: listeningSection,
            start: "top 40%",
            onEnter: () => {
              let i = 0;
              typingEl.textContent = "";
              const id = setInterval(() => {
                typingEl.textContent = LISTENING_TEXT.slice(0, i);
                i += 1;
                if (i > LISTENING_TEXT.length) clearInterval(id);
              }, 28);
            },
            once: true,
          });
        }
      } else {
        const typingEl = root.querySelector("[data-typing-transcript]");
        if (typingEl) typingEl.textContent = LISTENING_TEXT;
        gsap.set("[data-listening-panel], [data-status-chip]", { opacity: 1 });
      }

      // Evaluation skill bars
      const evalSection = root.querySelector("[data-scene='evaluation']");
      if (evalSection) {
        gsap.fromTo(
          "[data-skill-grid]",
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.5,
            scrollTrigger: { trigger: evalSection, start: "top 65%" },
          },
        );
        const evalValues = [86, 78, 88, 81, 84, 84];
        evalSection.querySelectorAll("[data-skill-fill]").forEach((fill, i) => {
          const target = evalValues[i] || 70;
          const valEl = fill
            .closest("[data-skill-bar]")
            ?.querySelector("[data-skill-value]");
          gsap.to(fill, {
            scaleX: target / 100,
            duration: 0.8,
            delay: i * 0.08,
            ease: "power2.out",
            scrollTrigger: { trigger: evalSection, start: "top 60%", once: true },
            onUpdate: function onUpdate() {
              if (valEl) {
                valEl.textContent = Math.round(target * this.progress());
              }
            },
          });
        });
        gsap.fromTo(
          "[data-eval-scanner]",
          { top: "0%" },
          {
            top: "100%",
            duration: 1.2,
            repeat: 2,
            ease: "power1.inOut",
            scrollTrigger: { trigger: evalSection, start: "top 55%", once: true },
          },
        );
      }

      // Transformation
      const transformSection = root.querySelector("[data-scene='transformation']");
      if (transformSection) {
        const transformTl = gsap.timeline({
          scrollTrigger: {
            trigger: transformSection,
            start: pinEnabled ? "top top" : "top 70%",
            end: pinEnabled ? "+=140%" : "top 40%",
            pin: pinEnabled,
            scrub: pinEnabled ? 1 : false,
          },
        });
        transformTl
          .fromTo(
            "[data-before-card]",
            { opacity: 0, x: -40 },
            { opacity: 1, x: 0, duration: 0.4 },
          )
          .fromTo(
            "[data-before-card]",
            { opacity: 1, scale: 1 },
            { opacity: 0.3, scale: 0.95, duration: 0.35 },
          )
          .fromTo(
            "[data-after-card]",
            { opacity: 0, x: 40 },
            { opacity: 1, x: 0, duration: 0.5 },
          )
          .fromTo(
            "[data-transform-score]",
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, stagger: 0.08, duration: 0.35 },
            "-=0.2",
          );

        transformSection.querySelectorAll("[data-count-target]").forEach((el) => {
          const target = Number(el.getAttribute("data-count-target")) || 0;
          const from = Number(el.getAttribute("data-count-from")) || 0;
          const counter = { val: from };
          gsap.to(counter, {
            val: target,
            duration: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: transformSection,
              start: "top 50%",
              once: true,
            },
            onUpdate: () => {
              el.textContent = Math.round(counter.val);
            },
          });
        });
      }

      // Module cards stagger
      gsap.fromTo(
        "[data-module-card]",
        { opacity: 0, x: -30 },
        {
          opacity: 1,
          x: 0,
          stagger: 0.12,
          duration: 0.5,
          scrollTrigger: { trigger: "[data-scene='modules']", start: "top 65%" },
        },
      );

      // Mock preview
      const mockSection = root.querySelector("[data-scene='mock']");
      if (mockSection) {
        gsap.fromTo(
          "[data-mock-panel]",
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            scrollTrigger: { trigger: mockSection, start: "top 65%" },
          },
        );
        gsap.fromTo(
          "[data-mock-chip]",
          { opacity: 0 },
          {
            opacity: 1,
            stagger: 0.15,
            duration: 0.3,
            scrollTrigger: { trigger: mockSection, start: "top 55%", once: true },
          },
        );
        const mockEl = root.querySelector("[data-mock-transcript]");
        if (mockEl) {
          ScrollTrigger.create({
            trigger: mockSection,
            start: "top 50%",
            once: true,
            onEnter: () => {
              mockEl.textContent = MOCK_TEXT;
            },
          });
        }
        gsap.to("[data-turn-counter]", {
          innerText: 3,
          duration: 0.01,
          snap: { innerText: 1 },
          scrollTrigger: {
            trigger: mockSection,
            start: "top 40%",
            end: "top 20%",
            scrub: true,
          },
        });
      }

      // Review ring + feedback
      const reviewSection = root.querySelector("[data-scene='review']");
      if (reviewSection) {
        gsap.to("[data-review-ring]", {
          strokeDashoffset: 326.7 * (1 - 0.84),
          duration: 1.2,
          ease: "power2.out",
          scrollTrigger: { trigger: reviewSection, start: "top 60%", once: true },
        });
        gsap.to("[data-review-overall]", {
          textContent: 84,
          duration: 1.2,
          snap: { textContent: 1 },
          ease: "power2.out",
          scrollTrigger: { trigger: reviewSection, start: "top 60%", once: true },
        });
        const reviewPanel = reviewSection.querySelector("[data-review-panel]");
        if (reviewPanel) {
          const reviewValues = [86, 78, 88, 81, 84];
          reviewPanel.querySelectorAll("[data-skill-fill]").forEach((fill, i) => {
            const target = reviewValues[i];
            if (!target) return;
            const valEl = fill
              .closest("[data-skill-bar]")
              ?.querySelector("[data-skill-value]");
            gsap.to(fill, {
              scaleX: target / 100,
              duration: 0.6,
              delay: 0.2 + i * 0.06,
              ease: "power2.out",
              scrollTrigger: { trigger: reviewSection, start: "top 55%", once: true },
              onComplete: () => {
                if (valEl) valEl.textContent = target;
              },
            });
          });
        }
        gsap.fromTo(
          "[data-feedback-note]",
          { opacity: 0, x: -12 },
          {
            opacity: 1,
            x: 0,
            stagger: 0.12,
            duration: 0.4,
            scrollTrigger: { trigger: reviewSection, start: "top 50%", once: true },
          },
        );
      }

      // Progress chart
      const progressSection = root.querySelector("[data-scene='progress']");
      if (progressSection) {
        gsap.to("[data-progress-line]", {
          strokeDashoffset: 0,
          duration: 1.2,
          ease: "power2.out",
          scrollTrigger: { trigger: progressSection, start: "top 60%", once: true },
        });
        gsap.to("[data-progress-dot]", {
          fill: "var(--lime)",
          stroke: "var(--lime)",
          stagger: 0.2,
          duration: 0.3,
          scrollTrigger: { trigger: progressSection, start: "top 55%", once: true },
        });
        gsap.fromTo(
          "[data-interview-ready]",
          { opacity: 0, scale: 0.8 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.6,
            scrollTrigger: { trigger: progressSection, start: "top 45%", once: true },
          },
        );
      }

      // Final CTA
      gsap.fromTo(
        "[data-final-content]",
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: "[data-scene='final']", start: "top 70%" },
        },
      );

      // Nav fade in
      gsap.fromTo(
        "[data-landing-nav]",
        { y: -20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, delay: 0.2 },
      );
    }, root);

    const refresh = () => ScrollTrigger.refresh();
    if (smoothScrollEnabled) {
      window.setTimeout(refresh, 100);
    } else {
      refresh();
    }

    return () => {
      ctx.revert();
    };
  }, [rootRef, pathRef, reducedMotion, onPhaseChange, smoothScrollEnabled]);
}
