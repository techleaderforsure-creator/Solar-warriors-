import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { mountSolarHeroScene, SolarSceneController } from '../three/solarScene3D';

interface HeroSolarStageProps {
  onAnalyzeHome: () => void;
  onExploreInsights: () => void;
  onLoadDemo: () => void;
}

export function HeroSolarStage({
  onAnalyzeHome,
  onExploreInsights,
  onLoadDemo,
}: HeroSolarStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SolarSceneController | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctrl = mountSolarHeroScene(container, {
      reducedMotion,
      onWebGLUnavailable: () => setWebglUnavailable(true),
    });
    controllerRef.current = ctrl;

    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    controllerRef.current?.setMouseNormalized(nx, ny);
  };

  return (
    <section
      aria-label="Solar Sync 3D Hero Stage"
      onPointerMove={handlePointerMove}
      className="relative w-full min-h-[620px] lg:min-h-[640px] overflow-hidden border-b border-amber-500/20 bg-[#060b18]"
    >
      {/* Isolated WebGL canvas container (no backdrop-filter overlays on top) */}
      <div
        ref={mountRef}
        data-testid="solar-3d-canvas-host"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Graceful CSS/SVG fallback if WebGL is disabled */}
      {webglUnavailable && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(251,191,36,0.45),rgba(234,88,12,0.18)_28%,rgba(6,11,24,0.98)_65%)]"
        />
      )}

      {/* Subtle readability gradient scrim behind center text only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,11,24,0.48)_0%,rgba(6,11,24,0.18)_55%,rgba(6,11,24,0.68)_100%)]"
      />

      {/* Semantic DOM Hero Content */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-52 sm:pb-16 lg:pt-14 lg:pb-20 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="inline-flex items-center gap-3 text-xs font-mono tracking-[0.22em] text-amber-300 uppercase px-4 py-1.5 rounded-lg bg-[#070e20]/80 border border-amber-400/25"
        >
          <span>ANALYZE</span>
          <span aria-hidden="true" className="text-amber-500">
            •
          </span>
          <span>PLAN</span>
          <span aria-hidden="true" className="text-amber-500">
            •
          </span>
          <span>SAVE</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="mt-4 font-display text-4xl sm:text-6xl font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] text-balance"
        >
          Solar Sync
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.14 }}
          className="mt-2.5 text-lg sm:text-2xl font-medium text-amber-100 max-w-2xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] text-balance"
        >
          Your Smart Rooftop Solar &amp; Power-Cut Backup Advisor
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.2 }}
          className="mt-3 text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed bg-[#070e20]/78 px-4 py-2 rounded-xl border border-white/10"
        >
          Understand your solar potential. Estimate your savings. Plan smarter backup power.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.26 }}
          className="mt-5 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={onAnalyzeHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 rounded-xl hover:from-amber-300 hover:to-amber-400 shadow-[0_8px_28px_rgba(245,158,11,0.35)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Analyze My Home</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onExploreInsights}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0b152d]/90 border border-sky-400/35 rounded-xl hover:border-sky-300/60 hover:bg-[#111f3f] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <span>Explore Solar Insights</span>
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-emerald-300 bg-[#0b152d]/90 border border-emerald-400/35 rounded-xl hover:border-emerald-300/60 hover:bg-[#102235] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <span>Load Demo Household</span>
          </button>
        </motion.div>

        <p className="mt-5 text-xs font-medium tracking-wide text-slate-300/90 bg-[#070e20]/75 px-3.5 py-1.5 rounded-lg border border-white/10">
          Clean Energy. Smarter Decisions. A Brighter Tomorrow.
        </p>
      </div>
    </section>
  );
}
