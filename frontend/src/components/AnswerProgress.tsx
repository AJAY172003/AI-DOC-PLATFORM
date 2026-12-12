import { useEffect, useState } from 'react';
import { getRecentMetrics } from '../services/api';

// Short excerpts displayed while a response is pending.
const lyrics = [
  { line: 'Birds of a feather, we should stick together.', song: 'BIRDS OF A FEATHER · Billie Eilish' },
  { line: "Don't you want me like I want you, baby?", song: 'APT. · ROSÉ & Bruno Mars' },
  { line: 'The category is dance or die.', song: 'Abracadabra · Lady Gaga' },
];

export function AnswerProgress({ mode }: { mode: 'chat' | 'agent' }) {
  const [elapsed, setElapsed] = useState(0);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [firstLyric] = useState(() => Math.floor(Math.random() * lyrics.length));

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
  const lyric = lyrics[(firstLyric + Math.floor(elapsed / 8)) % lyrics.length];
  return (
    <div className="min-w-0">
      <p role="status" className="text-xs text-ink-500">
        {remaining !== null && remaining > 0
          ? `About ${remaining}s left · based on previous AI response times`
          : `Generating answer · ${elapsed}s elapsed${estimate !== null ? ' · taking longer than estimated' : ''}`}
      </p>
      <p aria-live="off" className="mt-2 text-xs italic leading-relaxed text-[#829487]">“{lyric.line}” <span className="not-italic text-[#a0ada2]">— {lyric.song}</span></p>
    </div>
  );
}
