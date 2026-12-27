/** `endsAt` is set while the timer runs. `left` holds the seconds while it is paused. */
export type Timer = { endsAt: number } | { left: number };

const FORGOTTEN_MS = 60 * 60_000;
const MINUTE_S = 60;

export const isActive = (timer: Timer): timer is { endsAt: number } => 'endsAt' in timer;

export const secondsLeft = (timer: Timer, now: number): number =>
  isActive(timer) ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.left;

export const isRinging = (timer: Timer, now: number): boolean => isActive(timer) && secondsLeft(timer, now) === 0;

/** An alarm that rang more than an hour ago is of no use to anyone. */
export const isForgotten = (timer: Timer, now: number): boolean => isActive(timer) && now - timer.endsAt > FORGOTTEN_MS;

const start = (seconds: number, now: number): Timer => ({ endsAt: now + seconds * 1000 });

/** Main button: start, pause, resume, or stop the alarm. Undefined means the timer is back at the beginning. */
export function toggle(timer: Timer | undefined, fullSeconds: number, now: number): Timer | undefined {
  if (!timer) return start(fullSeconds, now);
  if (isRinging(timer, now)) return undefined;
  return isActive(timer) ? { left: secondsLeft(timer, now) } : start(timer.left, now);
}

export function addMinute(timer: Timer | undefined, fullSeconds: number, now: number): Timer {
  if (!timer) return { left: fullSeconds + MINUTE_S };
  if (!isActive(timer)) return { left: timer.left + MINUTE_S };
  return { endsAt: Math.max(timer.endsAt, now) + MINUTE_S * 1000 };
}

const twoDigits = (value: number) => String(value).padStart(2, '0');

export const clock = (seconds: number): string => `${twoDigits(Math.floor(seconds / 60))}:${twoDigits(seconds % 60)}`;

/** Reads what `JSON.stringify([...timers])` saved. Anything unreadable counts as no timers. */
export function parseTimers(json: string | null): Map<number, Timer> {
  const timers = new Map<number, Timer>();
  let saved: unknown;
  try {
    saved = JSON.parse(json ?? '[]');
  } catch {
    return timers;
  }
  if (!Array.isArray(saved)) return timers;
  for (const entry of saved as unknown[]) {
    if (!Array.isArray(entry)) continue;
    const [step, timer] = entry as unknown[];
    if (typeof step !== 'number' || typeof timer !== 'object' || timer === null) continue;
    if ('endsAt' in timer && typeof timer.endsAt === 'number') timers.set(step, { endsAt: timer.endsAt });
    else if ('left' in timer && typeof timer.left === 'number') timers.set(step, { left: timer.left });
  }
  return timers;
}
