// Minimal, documentation-first header in the Ollama design language:
// paper-white canvas, a centered rounded display heading, a single status
// pill, and a llama mascot as the only ornament. No gradients or hero imagery.

export default function AuroraHero() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-20">
        <div className="mb-6 text-5xl" aria-hidden>
          🦙
        </div>

        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs text-neutral-500">
          <span className="h-1.5 w-1.5 rounded-full bg-neutral-900" />
          AI가 광고·바이럴을 걸러낸 진짜 후기
        </div>

        <h1 className="font-rounded text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">
          RealReview
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-neutral-500">
          커뮤니티의 실제 사용자 후기를 수집하고, AI가 광고를 걸러
          신뢰할 수 있는 여론만 보여드립니다.
        </p>
      </div>
    </header>
  );
}
