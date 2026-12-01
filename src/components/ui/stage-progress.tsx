import { Snowflake } from 'lucide-react';
import { getStageInfo, PROPAGATION_PIPELINE } from '@/lib/propagation/stages';
import type { OrderStatus } from '@/types/propagation';

export function StageBadge({
  status,
  frostHold = false,
}: {
  status: OrderStatus;
  frostHold?: boolean;
}) {
  if (frostHold && status !== 'cancelled' && status !== 'delivered') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-coral)] px-2.5 py-1 text-[11px] font-semibold tracking-tight text-[#0E0F12]">
        <Snowflake className="h-3 w-3" />
        Frost Hold
      </span>
    );
  }

  const info = getStageInfo(status);

  const toneClasses: Record<typeof info.tone, string> = {
    lime: 'bg-[var(--accent-lime)] text-[var(--accent-ink)]',
    amber: 'bg-[#2A2416] text-[var(--status-amber)] border border-[var(--status-amber)]/35',
    emerald:
      'bg-[#13291E] text-[var(--status-emerald)] border border-[var(--status-emerald)]/35',
    slate:
      'bg-[var(--bg-pill)] text-[var(--text-primary)] border border-[var(--border-strong)]',
    coral:
      'bg-[#2C161B] text-[var(--status-coral)] border border-[var(--status-coral)]/35',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight ${toneClasses[info.tone]}`}
    >
      {info.shortLabel}
      {status !== 'cancelled' && status !== 'delivered' && (
        <span className="ml-1 opacity-75 tabular-nums">{info.progressPct}%</span>
      )}
    </span>
  );
}

export function StageSegmentedBar({
  status,
  compact = false,
}: {
  status: OrderStatus;
  compact?: boolean;
}) {
  const info = getStageInfo(status);
  const trackStages = PROPAGATION_PIPELINE.slice(0, 6); // 6 biological milestones up to Shipped

  return (
    <div
      className="w-full"
      role="progressbar"
      aria-valuenow={info.progressPct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Propagation progress: ${info.label}`}
    >
      <div className={`grid grid-cols-6 gap-1 ${compact ? 'h-1' : 'h-1.5'}`}>
        {trackStages.map((stage, idx) => {
          const isCompleted =
            status !== 'cancelled' &&
            (info.stepIndex > idx || status === 'delivered');
          const isCurrent = status !== 'cancelled' && info.stepIndex === idx;

          return (
            <div
              key={stage.key}
              title={stage.label}
              className={`rounded-full transition-all duration-300 ${
                isCompleted
                  ? 'bg-[var(--accent-lime)]'
                  : isCurrent
                    ? 'bg-[var(--accent-lime)] shadow-[0_0_8px_rgba(221,242,71,0.45)]'
                    : 'bg-[var(--border-subtle)]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
