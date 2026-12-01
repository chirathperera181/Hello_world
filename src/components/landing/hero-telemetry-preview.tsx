'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Droplets, Ruler, Thermometer } from 'lucide-react';
import { PROPAGATION_PIPELINE } from '@/lib/propagation/stages';

const PREVIEW_STAGES = PROPAGATION_PIPELINE.slice(0, 6);

export function HeroTelemetryPreview() {
  const [activeIdx, setActiveIdx] = useState(2); // Default to Active Rooting
  const active = PREVIEW_STAGES[activeIdx];
  const rootMm = [2, 6, 24, 38, 46, 48][activeIdx] ?? 24;
  const humidity = [88, 86, 84, 75, 72, 72][activeIdx] ?? 84;
  const tempF = [75, 76, 76, 74, 73, 71][activeIdx] ?? 76;

  return (
    <div className="rounded-3xl border border-[var(--border-strong)] bg-[#17181E] p-5 sm:p-6 shadow-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] text-[#8E939E]">
            CHAMBER #B-04 · NH-26100
          </span>
          <h3 className="mt-0.5 text-base font-semibold text-white">
            Leaf Wall Mount
          </h3>
        </div>
        <span className="rounded-full bg-[var(--accent-lime)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)] tabular-nums">
          {active.shortLabel} · {active.progressPct}%
        </span>
      </div>

      {/* Studio botanical focal frame */}
      <div className="relative aspect-square max-w-[360px] mx-auto w-full overflow-hidden rounded-2xl bg-[#17181E] border border-white/5">
        <Image
          src="/products/scope.jpeg"
          alt="Leaf Wall Mount propagation chamber telemetry preview"
          fill
          sizes="(max-width: 1024px) 100vw, 480px"
          priority
          className="object-cover"
        />
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-full bg-black/70 backdrop-blur-md border border-white/10 px-4 py-1.5 text-xs text-white tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Thermometer className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            {tempF}°F
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Droplets className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            {humidity}% RH
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <Ruler className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            {rootMm}mm root
          </span>
        </div>
      </div>

      {/* Interactive 6-stage biological selector */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-6 gap-1.5 h-1.5">
          {PREVIEW_STAGES.map((stage, idx) => (
            <div
              key={stage.key}
              className={`rounded-full transition-all ${
                idx <= activeIdx
                  ? 'bg-[var(--accent-lime)]'
                  : 'bg-white/10'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {PREVIEW_STAGES.map((stage, idx) => (
            <button
              key={stage.key}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                idx === activeIdx
                  ? 'bg-[var(--accent-lime)] text-[var(--accent-ink)] font-semibold'
                  : 'bg-white/5 text-[#8E939E] hover:text-white'
              }`}
            >
              {stage.shortLabel}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#8E939E] leading-relaxed">
          {active.description}
        </p>
      </div>
    </div>
  );
}
