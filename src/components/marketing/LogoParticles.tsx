"use client";

import { useEffect, useRef } from "react";
import { asset } from "@/lib/base";

/**
 * The Spawn star mark, drawn as a field of particles behind the landing hero.
 * The SVG is sampled into particles that spring back to their place in the
 * logo and drift away from the mouse pointer as it moves. With reduced motion
 * requested, the logo is drawn once and stays still.
 */

type Particle = {
  // Home position, relative to the logo centre, in logo pixels (200x200 space)
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  size: number;
};

const LOGO_SPACE = 200;
const LOGO_RES = 400; // render the SVG at 2x so fine details are sampled
const SAMPLE_STEP = 1.6; // grid in LOGO_RES space (about 25x the first version)
const SAMPLE_MIN_ALPHA = 40;
const SPRING = 0.035;
const DAMPING = 0.88;
const MOUSE_RADIUS = 130;
const MOUSE_PUSH = 3.2;
const DRIFT = 2.4; // idle sway in px

export function LogoParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let particles: Particle[] = [];
    let raf = 0;
    let running = false;
    let width = 0;
    let height = 0;
    let logoScale = 1;
    let logoX = 0;
    let logoY = 0;
    let pointer: { x: number; y: number } | null = null;
    let color = "#f3f4ef";
    let colourTick = 0;

    const readInk = () => {
      const value = getComputedStyle(document.documentElement).getPropertyValue("--color-ink").trim();
      if (value) color = value;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      logoScale = Math.min(width, height) * 0.82 / LOGO_SPACE;
      logoX = width / 2;
      logoY = height / 2;
    };

    const buildParticles = (img: HTMLImageElement) => {
      const off = document.createElement("canvas");
      off.width = LOGO_RES;
      off.height = LOGO_RES;
      const octx = off.getContext("2d");
      if (!octx) return;
      octx.drawImage(img, 0, 0, LOGO_RES, LOGO_RES);
      const data = octx.getImageData(0, 0, LOGO_RES, LOGO_RES).data;
      const list: Particle[] = [];
      const toLogo = LOGO_SPACE / LOGO_RES;
      const half = LOGO_SPACE / 2;
      for (let y = 0; y < LOGO_RES; y += SAMPLE_STEP) {
        for (let x = 0; x < LOGO_RES; x += SAMPLE_STEP) {
          const sx = Math.floor(x);
          const sy = Math.floor(y);
          const alpha = data[(sy * LOGO_RES + sx) * 4 + 3];
          if (alpha < SAMPLE_MIN_ALPHA) continue;
          const jitterX = (Math.random() - 0.5) * SAMPLE_STEP * 0.7;
          const jitterY = (Math.random() - 0.5) * SAMPLE_STEP * 0.7;
          const hx = (x + SAMPLE_STEP / 2 + jitterX) * toLogo - half;
          const hy = (y + SAMPLE_STEP / 2 + jitterY) * toLogo - half;
          list.push({
            hx,
            hy,
            x: hx,
            y: hy,
            vx: 0,
            vy: 0,
            phase: Math.random() * Math.PI * 2,
            speed: 0.4 + Math.random() * 0.5,
            size: 0.5 + Math.random() * 0.45,
          });
        }
      }
      particles = list;
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      if (++colourTick % 30 === 0) readInk();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.5;
      const logoPixel = 1 / logoScale; // one canvas px in logo space
      const radius = MOUSE_RADIUS * logoPixel;
      const tau = Math.PI * 2;

      // One path for every particle keeps tens of thousands of dots fast.
      ctx.beginPath();
      for (const p of particles) {
        const swayX = Math.sin(time * 0.0011 * p.speed + p.phase) * DRIFT;
        const swayY = Math.cos(time * 0.0009 * p.speed + p.phase) * DRIFT;
        const tx = p.hx + swayX;
        const ty = p.hy + swayY;

        p.vx += (tx - p.x) * SPRING;
        p.vy += (ty - p.y) * SPRING;

        if (pointer) {
          // Pointer sits in canvas px; convert to logo space
          const px = (pointer.x - logoX) * logoPixel;
          const py = (pointer.y - logoY) * logoPixel;
          const dx = p.x - px;
          const dy = p.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.001 && dist < radius) {
            const force = (1 - dist / radius) * MOUSE_PUSH;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        p.vx *= DAMPING;
        p.vy *= DAMPING;
        p.x += p.vx;
        p.y += p.vy;

        const cx = logoX + p.x * logoScale;
        const cy = logoY + p.y * logoScale;
        ctx.moveTo(cx + p.size, cy);
        ctx.arc(cx, cy, p.size, 0, tau);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const loop = (time: number) => {
      if (!running) return;
      draw(time);
      raf = window.requestAnimationFrame(loop);
    };

    const start = () => {
      window.cancelAnimationFrame(raf);
      running = false;
      if (reduce.matches) {
        // Still frame: place particles on the logo and draw once.
        for (const p of particles) {
          p.x = p.hx;
          p.y = p.hy;
          p.vx = 0;
          p.vy = 0;
        }
        draw(0);
        return;
      }
      running = true;
      raf = window.requestAnimationFrame(loop);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onPointerLeave = () => {
      pointer = null;
    };
    const onResize = () => {
      resize();
      if (!running) draw(0);
    };

    readInk();
    resize();

    const img = new Image();
    img.src = asset("/spawn-mark.svg");
    img.onload = () => {
      buildParticles(img);
      draw(0); // paint the logo at rest before the first animation frame
      start();
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    reduce.addEventListener("change", start);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      reduce.removeEventListener("change", start);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
