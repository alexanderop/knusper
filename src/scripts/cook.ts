import '@ui-sdk/web/stepper';
import { ui } from '../i18n';
import { find, findAll, findButton } from './dom';
import { url } from '../url';
import { pageLang } from './lang';
import { addMinute, clock, isActive, isForgotten, isRinging, parseTimers, secondsLeft, toggle, type Timer } from './timer';

const BEEP_HZ = 1320;

interface Panel {
  element: HTMLElement;
  title: string;
  fullSeconds: number;
}

/** Plays the alarm. Browsers only allow sound after a tap, so `unlock` has to run in a click handler. */
function createAlarm() {
  let audio: AudioContext | undefined;
  return {
    unlock() {
      audio ??= new AudioContext();
      void audio.resume();
    },
    beep() {
      // Not every browser can vibrate, although the types say so.
      if ('vibrate' in navigator) navigator.vibrate([300, 150, 300]);
      if (audio?.state !== 'running') return;
      for (const offset of [0, 0.25, 0.5]) {
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        const start = audio.currentTime + offset;
        tone.frequency.value = BEEP_HZ;
        volume.gain.setValueAtTime(0.4, start);
        volume.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + 0.2);
      }
    },
  };
}

async function keepScreenOn() {
  if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
  try {
    await navigator.wakeLock.request('screen');
  } catch {
    // The phone refuses this in battery saving mode. Cooking still works.
  }
}

export function setupCooking(root: HTMLElementTagNameMap['ui-stepper']) {
  const t = ui[pageLang()];
  const steps = findAll(root, 'ui-stepper-panel');
  const previous = findButton(root, '[data-previous]');
  const next = findButton(root, '[data-next]');
  const running = findButton(root, '[data-running]');
  const announcement = find(root, '[data-alert]');
  const scroller = find(root, '.cook-steps');
  const last = steps.length - 1;
  const clamp = (step: number) => Math.min(last, Math.max(0, step));

  // The step lives in the URL hash, so a reload or a language switch stays on the same step.
  let current = clamp(Number(location.hash.slice(1)) || 0);

  const panels = new Map<number, Panel>();
  for (const [step, section] of steps.entries()) {
    const element = section.querySelector<HTMLElement>('[data-timer]');
    if (element) panels.set(step, { element, title: element.dataset['title'] ?? '', fullSeconds: Number(element.dataset['timer']) });
  }

  const storageKey = `knusper:timers:${root.dataset['slug'] ?? ''}`;
  const timers = parseTimers(localStorage.getItem(storageKey));
  for (const [step, timer] of timers) {
    if (!panels.has(step) || isForgotten(timer, Date.now())) timers.delete(step);
  }
  const announced = new Set<number>();
  const alarm = createAlarm();

  const buttonLabel = (timer: Timer | undefined, now: number) => {
    if (!timer) return t.timerStart;
    if (isRinging(timer, now)) return t.timerStop;
    return isActive(timer) ? t.timerPause : t.timerResume;
  };

  function renderPanels(now: number) {
    for (const [step, { element, fullSeconds }] of panels) {
      const timer = timers.get(step);
      element.classList.toggle('is-ringing', timer !== undefined && isRinging(timer, now));
      find(element, '.panel-time').textContent = clock(timer ? secondsLeft(timer, now) : fullSeconds);
      find(element, '[data-timer-toggle]').textContent = buttonLabel(timer, now);
    }
  }

  /** The bar at the bottom shows the next timer that runs on another step. */
  function renderRunning(now: number) {
    const [elsewhere] = [...timers]
      .flatMap(([step, timer]) => (step !== current && isActive(timer) ? [{ step, timer }] : []))
      .toSorted((a, b) => a.timer.endsAt - b.timer.endsAt);
    running.hidden = !elsewhere;
    if (!elsewhere) return;
    const { step, timer } = elsewhere;
    const ringing = isRinging(timer, now);
    running.dataset['running'] = String(step);
    running.classList.toggle('is-ringing', ringing);
    running.textContent = `${panels.get(step)?.title ?? ''} · ${ringing ? t.timerDone : clock(secondsLeft(timer, now))}`;
  }

  function renderTimers() {
    const now = Date.now();
    renderPanels(now);
    renderRunning(now);
  }

  function show(step: number) {
    current = clamp(step);
    history.replaceState(null, '', `#${current}`);
    root.value = String(current);
    previous.disabled = current === 0;
    next.textContent = current === last ? t.finish : t.next;
    scroller.scrollTo(0, 0);
    renderTimers();
  }

  function goTo(step: number) {
    show(step);
    const section = steps[current];
    if (section) find(section, 'h1').focus({ preventScroll: true });
  }

  function update(step: number, timer: Timer | undefined) {
    if (timer) timers.set(step, timer);
    else timers.delete(step);
    announced.delete(step);
    announcement.textContent = '';
    localStorage.setItem(storageKey, JSON.stringify([...timers]));
    renderTimers();
  }

  function tick() {
    const now = Date.now();
    const ringing = [...timers].filter(([, timer]) => isRinging(timer, now));
    for (const [step] of ringing) {
      if (announced.has(step)) continue;
      announced.add(step);
      announcement.textContent = `${panels.get(step)?.title ?? ''}: ${t.timerDone}`;
    }
    if (ringing.length > 0 && Math.floor(now / 1000) % 2 === 0) alarm.beep();
    renderTimers();
  }

  for (const [step, { element, fullSeconds }] of panels) {
    findButton(element, '[data-timer-toggle]').addEventListener('click', () => {
      alarm.unlock();
      update(step, toggle(timers.get(step), fullSeconds, Date.now()));
    });
    findButton(element, '[data-timer-more]').addEventListener('click', () => {
      update(step, addMinute(timers.get(step), fullSeconds, Date.now()));
    });
  }

  root.addEventListener('valuechange', ({ detail }) => {
    show(Number(detail.value));
  });
  previous.addEventListener('click', () => {
    goTo(current - 1);
  });
  next.addEventListener('click', () => {
    if (current < last) {
      goTo(current + 1);
      return;
    }
    localStorage.removeItem(storageKey);
    location.assign(find(root, '.back').getAttribute('href') ?? url(''));
  });
  running.addEventListener('click', () => {
    goTo(Number(running.dataset['running']));
  });
  document.addEventListener('keydown', (event) => {
    // The step bar and the number field use the arrow keys themselves.
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowRight') goTo(current + 1);
    if (event.key === 'ArrowLeft') goTo(current - 1);
  });
  document.addEventListener('visibilitychange', () => void keepScreenOn());

  void keepScreenOn();
  show(current);
  setInterval(tick, 1000);
}
