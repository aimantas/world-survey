import { progress } from '../game/progress.js';
import { t } from '../i18n/index.js';

// Flags are printed on a separate layer behind the transparent globe. Stagger each
// margin independently so that a full-height globe doesn't hide the whole flight.
// Country, distance from the edge (%), width (px), fall time (s), initial progress (%).
const margins = [
  [['JPN', 7, 42, 34, 24], ['BRA', 15, 32, 29, 8], ['FRA', 4, 27, 38, 51],
   ['SWE', 11, 38, 32, 76], ['KEN', 5, 28, 31, 93], ['ITA', 19, 34, 39, 38], ['IND', 23, 27, 30, 86]],
  [['CAN', 10, 43, 35, 18], ['ZAF', 5, 33, 30, 42], ['KOR', 8, 39, 34, 68],
   ['LTU', 18, 30, 32, 84], ['CHE', 16, 29, 39, 33], ['AUS', 4, 26, 31, 94], ['ARG', 25, 30, 35, 6]],
];

export function homeMap({ data, globe }) {
  const layer = document.createElement('div');
  layer.className = 'flag-fall';
  layer.setAttribute('aria-hidden', 'true');
  margins.forEach((lane, side) => {
    lane.forEach(([iso, edge, width, time, phase], i) => {
      const src = data.get(iso)?.flag;
      if (!src) return;
      const flag = document.createElement('img');
      flag.alt = '';
      flag.addEventListener('error', () => flag.remove(), { once: true });
      flag.src = src;
      flag.style[side ? 'right' : 'left'] = edge + '%';
      flag.style.setProperty('--flag-size', width + 'px');
      flag.style.setProperty('--fall-time', time + 's');
      flag.style.animationDelay = -(time * phase / 100) + 's';
      if (i > 3) flag.className = 'flag-far';
      layer.append(flag);
    });
  });
  const stage = document.getElementById('globe-stage');
  const motion = document.createElement('button');
  motion.type = 'button';
  motion.className = 'home-motion';
  stage.before(layer);
  document.getElementById('panel').before(motion);

  function setMotion(on) {
    globe.idle(on);
    layer.classList.toggle('is-paused', !on);
    motion.title = t(on ? 'home.motion.pause' : 'home.motion.resume');
    motion.setAttribute('aria-label', motion.title);
    const path = on ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M6 4v16l13-8Z';
    motion.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  }
  setMotion(progress.setting('homeMotion') !== false);
  motion.addEventListener('click', () => {
    const on = progress.setting('homeMotion') === false;
    progress.setting('homeMotion', on);
    setMotion(on);
  });

  return {
    stop() {
      layer.remove();
      motion.remove();
      globe.idle(false);
    },
  };
}
