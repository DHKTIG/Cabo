import { state } from './core.mjs';

let svgPromise;
let svgSerial = 0;
let hintTimer;
let reactionTimer;
let lastHintKey = '';

function loadSvg() {
  if (!svgPromise) {
    svgPromise = fetch('/assets/mist-drop.svg')
      .then((response) => {
        if (!response.ok) throw new Error('吉祥物资源加载失败');
        return response.text();
      })
      .then((text) => new DOMParser().parseFromString(text, 'image/svg+xml').documentElement);
  }
  return svgPromise;
}

function cloneSvg(source) {
  const svg = source.cloneNode(true);
  const suffix = `mascot-${++svgSerial}`;
  const ids = new Map();
  svg.querySelectorAll('[id]').forEach((element) => {
    const previous = element.id;
    const next = `${previous}-${suffix}`;
    ids.set(previous, next);
    element.id = next;
  });
  svg.querySelectorAll('*').forEach((element) => {
    for (const attribute of ['fill', 'stroke', 'filter', 'clip-path', 'mask']) {
      const value = element.getAttribute(attribute);
      if (!value || !value.includes('url(#')) continue;
      let next = value;
      for (const [previous, current] of ids) {
        next = next.replaceAll(`url(#${previous})`, `url(#${current})`);
      }
      element.setAttribute(attribute, next);
    }
  });
  svg.classList.add('mascot-svg');
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

export async function mountMascot(host) {
  if (!host || host.dataset.mounted === 'true') return;
  const source = await loadSvg();
  host.appendChild(cloneSvg(source));
  host.dataset.mounted = 'true';
}

export async function mountMascots(root = document) {
  await Promise.all([...root.querySelectorAll('[data-mascot]')].map(mountMascot));
}

export function setMascotExpression(host, expression) {
  if (host) host.dataset.expression = expression;
}

export function reactMascot(expression = 'happy', duration = 1200) {
  const host = document.querySelector('.mascot-companion');
  if (!host) return;
  clearTimeout(reactionTimer);
  host.dataset.expression = expression;
  host.classList.remove('is-bouncing', 'is-celebrating', 'is-surprised');
  void host.offsetWidth;
  host.classList.add(expression === 'happy' ? 'is-celebrating' : expression === 'surprised' ? 'is-surprised' : 'is-bouncing');
  reactionTimer = setTimeout(() => {
    host.dataset.expression = 'idle';
    host.classList.remove('is-bouncing', 'is-celebrating', 'is-surprised');
  }, duration);
}

export function celebrateMascot() {
  reactMascot('happy', 1500);
}

export function surpriseMascot() {
  reactMascot('surprised', 1100);
}

export function showMascotHint(text, key = '', duration = 2800) {
  const hint = document.getElementById('mascotHint');
  if (!hint) return;
  if (key && lastHintKey === key) return;
  if (key) lastHintKey = key;
  hint.textContent = text;
  hint.classList.add('show');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hint.classList.remove('show'), duration);
}

export function resetMascotHints() {
  lastHintKey = '';
  clearTimeout(hintTimer);
  document.getElementById('mascotHint')?.classList.remove('show');
}

function contextualHint() {
  if (state.mode === 'peek') return '先看 2 张牌，记住位置。';
  if (state.mode === 'claim') return '选 1–3 张手牌换出。';
  if (state.mode === 'place') return '点一张手牌，把摸到的牌换进去。';
  if (state.mode === 'peekSelf') return '点自己一张牌偷看。';
  if (state.mode === 'spy') return '点对手的一张牌偷看。';
  if (state.mode === 'swap') return '点两张牌交换位置。';
  return '记住位置，比对手先压到最低。';
}

function bindCompanion() {
  const host = document.querySelector('.mascot-companion');
  if (!host || host.dataset.bound === 'true') return;
  host.dataset.bound = 'true';
  const show = () => {
    reactMascot('happy', 700);
    showMascotHint(contextualHint(), '', 2600);
  };
  host.addEventListener('click', show);
  host.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    show();
  });
}

export async function initMascots() {
  await mountMascots();
  bindCompanion();
}
