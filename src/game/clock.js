// Round times, score bonuses and delayed actions share the same clock. A quit
// prompt can open during the countdown, the camera flight or the answer reveal.
export function gameClock() {
  let pausedAt = null;
  let excluded = 0;
  const now = () => (pausedAt ?? performance.now()) - excluded;
  const pending = new Set();
  function schedule(job) {
    job.id = setTimeout(() => {
      pending.delete(job);
      job.run();
    }, Math.max(0, job.due - now()));
  }
  return {
    now,
    get paused() { return pausedAt !== null; },
    delay(run, ms) {
      const job = { run, due: now() + ms };
      pending.add(job);
      if (pausedAt === null) schedule(job);
      return () => { clearTimeout(job.id); pending.delete(job); };
    },
    pause() {
      if (pausedAt !== null) return;
      pausedAt = performance.now();
      for (const job of pending) clearTimeout(job.id);
    },
    resume() {
      if (pausedAt === null) return;
      excluded += performance.now() - pausedAt;
      pausedAt = null;
      for (const job of pending) schedule(job);
    },
    stop() {
      for (const job of pending) clearTimeout(job.id);
      pending.clear();
    },
  };
}
