'use client';

import { useEffect, useState } from 'react';

// Animated progress shown while a (slow, 20~30s) search runs. We can't get real
// backend progress, so we cycle through plausible stages on a timer purely to
// signal that work is happening and the app hasn't frozen.

const STAGES = [
  { icon: '🔎', label: '커뮤니티에서 후기 수집 중...' },
  { icon: '💬', label: '게시글과 댓글을 읽는 중...' },
  { icon: '🧹', label: '광고·바이럴 의심 글 필터링 중...' },
  { icon: '🤖', label: 'AI가 실제 여론을 분석 중... (최대 30초)' },
];

const STAGE_INTERVAL_MS = 3500;

export default function SearchProgress() {
  const [stage, setStage] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const stageTimer = setInterval(() => {
      // Hold on the final stage instead of looping back to the start.
      setStage(prev => Math.min(prev + 1, STAGES.length - 1));
    }, STAGE_INTERVAL_MS);
    const secTimer = setInterval(() => setElapsed(prev => prev + 1), 1000);
    return () => {
      clearInterval(stageTimer);
      clearInterval(secTimer);
    };
  }, []);

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-8 mb-8">
      <div className="flex flex-col items-center text-center">
        {/* Pulsing animated icon */}
        <div className="relative mb-4">
          <div className="absolute inset-0 rounded-full bg-neutral-300 opacity-30 animate-ping" />
          <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-neutral-100 text-3xl">
            {STAGES[stage].icon}
          </div>
        </div>

        <p className="text-neutral-800 font-medium">{STAGES[stage].label}</p>
        <p className="text-xs text-neutral-400 mt-1">경과 {elapsed}초</p>

        {/* Stage dots */}
        <div className="flex gap-2 mt-4">
          {STAGES.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all duration-500 ${
                i <= stage ? 'w-6 bg-neutral-900' : 'w-2 bg-neutral-200'
              }`}
            />
          ))}
        </div>

        {/* Indeterminate progress bar */}
        <div className="w-full max-w-md mt-5 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
          <div className="h-full w-1/3 bg-neutral-900 rounded-full animate-[progress_1.5s_ease-in-out_infinite]" />
        </div>
      </div>

      {/* Skeleton result cards */}
      <div className="space-y-3 mt-8">
        {[0, 1, 2].map(i => (
          <div key={i} className="border border-neutral-100 rounded-lg p-4">
            <div className="h-4 bg-neutral-200 rounded w-2/3 animate-pulse" />
            <div className="h-3 bg-neutral-100 rounded w-1/3 mt-2 animate-pulse" />
            <div className="h-3 bg-neutral-100 rounded w-full mt-3 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
