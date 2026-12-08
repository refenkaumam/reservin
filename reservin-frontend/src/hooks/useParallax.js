import { useEffect, useState } from "react";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Scroll parallax offset (px) dengan rAF agar tetap 60fps tanpa layout thrashing.
 */
export function useScrollParallax(speed = 0.25, maxOffset = 120) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const raw = window.scrollY * speed;
      const next = Math.max(-maxOffset, Math.min(raw, maxOffset));
      setOffset(next);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [speed, maxOffset]);

  return offset;
}

/**
 * Pointer parallax halus (px) untuk layar penuh seperti Intro.
 */
export function usePointerParallax(strength = 18) {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let rafId = 0;
    const onMove = (e) => {
      if (rafId) return;
      const { clientX, clientY } = e;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const nx = (clientX / window.innerWidth - 0.5) * 2;
        const ny = (clientY / window.innerHeight - 0.5) * 2;
        setPos({ x: nx * strength, y: ny * strength });
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [strength]);

  return pos;
}
