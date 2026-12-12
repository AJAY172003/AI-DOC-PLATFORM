import { useEffect, useState } from 'react';
import { getRecentMetrics } from '../services/api';

export function AnswerProgress({ mode }: { mode: 'chat' | 'agent' }) {
  const [elapsed, setElapsed] = useState(0);
  const [estimate, setEstimate] = useState<number | null>(null);

  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    let active = true;

    // Chat metrics measure model generation, not the entire request. They provide
    // a rough estimate only; agent calls do not record comparable request timings.
    if (mode === 'chat') {
      getRecentMetrics(50).then((metrics) => {
        const times = metrics
          .filter((metric) => metric.operation === 'rag_chat' && Number.isFinite(metric.latency_ms) && metric.latency_ms > 0)
          .map((metric) => metric.latency_ms)
          .sort((a, b) => a - b);
        if (active && times.length >= 3) {
          setEstimate(Math.ceil(times[Math.floor(times.length / 2)] / 1000));
        }
      }).catch(() => { /* Elapsed time remains available if metrics are unavailable. */ });
    }

    return () => { active = false; window.clearInterval(timer); };
  }, [mode]);

  const remaining = estimate === null ? null : estimate - elapsed;
  return (
    <span role="status" aria-live="polite" className="text-xs text-ink-500">
      {remaining !== null && remaining > 0
        ? `About ${remaining}s left · based on previous AI response times`
        : `Generating answer · ${elapsed}s elapsed${estimate !== null ? ' · taking longer than estimated' : ''}`}
    </span>
  );
}
