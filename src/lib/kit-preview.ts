import { kitFireworks } from './kit-fireworks';

const launch = 1660;
const landing = 980;
const end = launch + 1850;

function initializeKit(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.kit-stage')!;
  const chest = root.querySelector<HTMLElement>('.treasure')!;
  const lid = root.querySelector<SVGGElement>('.lid')!;
  const command = root.querySelector<HTMLElement>('code span')!;
  const replay = root.querySelector<HTMLButtonElement>('.replay')!;
  const inventory = root.querySelector<HTMLElement>('.loot')!;
  const slots = [...inventory.querySelectorAll('button')];
  const hint = root.querySelector<HTMLElement>('.caption > span')!;
  const guide = root.querySelector<HTMLAnchorElement>('.caption a')!;
  const canvas = root.querySelector('canvas')!;
  const effects = kitFireworks(canvas);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;
  const drops = slots.map((button) => ({
    image: button.querySelector('img')!,
    delay: 0,
    x: 0,
    y: 0,
  }));
  let visible = false;
  let elapsed = end;
  let previous = 0;
  let frame = 0;
  let typed = -1;
  let picked = -1;
  let selected = -1;
  let landed = false;
  let pop: Animation | undefined;

  function measure() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    canvas.width = Math.round(width / 2);
    canvas.height = Math.round(height / 2);
    slots.forEach((slot, i) => {
      const drop = drops[i]!;
      drop.x = slot.offsetLeft + slot.offsetWidth / 2 - width / 2;
      drop.y = slot.offsetTop + slot.offsetHeight / 2 - height / 2;
      const row = Math.round(
        (slot.offsetTop - slots[0]!.offsetTop) / slot.offsetHeight,
      );
      drop.delay =
        row * 84 + Math.max(0, 3 - Math.abs(drop.x) / slot.offsetWidth) * 23;
    });
  }

  function caption(index: number) {
    const slot = slots[index];
    guide.hidden = !slot;
    hint.hidden = !!slot;
    if (slot) {
      guide.href = slot.dataset.href!;
      guide.querySelector('span')!.textContent =
        slot.getAttribute('aria-label');
    }
  }

  function select(index: number) {
    slots[selected]?.setAttribute('aria-pressed', 'false');
    selected = index;
    root.dataset.selected = String(index);
    slots[selected]?.setAttribute('aria-pressed', 'true');
    caption(index);
  }

  function controls(playing: boolean) {
    root.toggleAttribute('data-playing', playing);
    const label = playing ? replay.dataset.skip! : replay.dataset.replay!;
    replay.setAttribute('aria-label', label);
    replay.title = label;
  }

  function settle() {
    landed = true;
    controls(false);
    command.style.width = '';
    chest.style.opacity = '0';
    inventory.inert = false;
    for (const { image } of drops) {
      image.style.opacity = '';
      image.style.transform = '';
    }
  }

  function finish() {
    elapsed = end;
    if (!landed) settle();
    effects?.clear();
  }

  function opening(ms: number) {
    const chars =
      1 + Math.floor(ms / 53) - Number(ms >= 530) - Number(ms >= 795);
    const length = Math.min(chars, command.textContent.length);
    if (length !== typed) {
      command.style.width = length + 'ch';
      typed = length;
    }
    const compression = Math.max(0, (ms - launch + 240) / 240);
    const wobble =
      Math.sin(ms / 190) * 1.8 + Math.sin(ms / 40) * compression * 4;
    const rise = Math.sin(ms / 180) * 4 + compression * 11;
    chest.style.transform = `translateY(${rise}px) rotate(${wobble}deg) scale(${1 + compression * 0.1},${1 - compression * 0.19})`;
  }

  function release(ms: number) {
    const open = Math.min(ms / 340, 1);
    chest.style.opacity = String(1 - open * open);
    chest.style.transform = `translateY(${24 * open}px)`;
    lid.style.transform = `translateY(${-30 * open}px) rotate(${open * -22}deg)`;
    for (const { image, delay, x, y } of drops) {
      const t = Math.min(1, (ms - delay) / (landing - 230));
      if (t <= 0) continue;
      const flight = Math.min(1, t / 0.79);
      const arc = 4 * flight * (1 - flight);
      const bounce = Math.sin((Math.max(0, t - 0.79) * Math.PI) / 0.21);
      const dx = x * (flight - 1 + 0.11 * arc);
      const dy = y * (flight - 1) - arc * (y < -30 ? 43 : 30) - 7 * bounce;
      const scale = Math.min(1, t * 2.8) + 0.14 * arc;
      const spin = Math.sign(x) * (flight - 1) * 125;
      image.style.opacity = String(Math.min(1, t * 6));
      image.style.transform = `translate(${dx}px,${dy}px) rotate(${spin}deg) scale(${scale})`;
    }
    if (ms > 720) inventory.inert = false;
  }

  function tick(now: number) {
    frame = 0;
    if (previous) elapsed += now - previous;
    previous = now;
    effects?.clear();
    if (picked !== -1) {
      if (elapsed >= 680) return;
      const { x, y } = drops[picked]!;
      effects?.pick((canvas.width + x) / 2, (canvas.height + y) / 2, elapsed);
    } else {
      if (elapsed >= end) return finish();
      if (elapsed < launch) opening(elapsed);
      else if (elapsed < launch + landing) release(elapsed - launch);
      else if (!landed) settle();
      effects?.reveal(elapsed - launch);
    }
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (visible && !document.hidden && elapsed < (picked === -1 ? end : 680)) {
      frame = requestAnimationFrame(tick);
    }
  }

  function play(resume = 0) {
    pop?.cancel();
    landed = false;
    select(-1);
    picked = -1;
    typed = -1;
    elapsed = resume;
    controls(true);
    inventory.inert = true;
    chest.style.opacity = '1';
    lid.style.transform = '';
    for (const { image } of drops) image.style.opacity = '0';
    effects?.clear();
    opening(Math.min(elapsed, launch));
    schedule();
  }

  function interact(index: number) {
    finish();
    select(index);
    if (reduced.matches) return;
    pop?.cancel();
    pop = drops[index]!.image.animate(
      [
        { transform: 'translateY(0)' },
        {
          transform: 'translateY(-13px) rotate(-13deg) scale(1.13)',
          offset: 0.32,
        },
        { transform: 'translateY(1px) rotate(6deg)', offset: 0.7 },
        { transform: 'translateY(0)' },
      ],
      { duration: 440, easing: 'ease-out' },
    );
    if (!effects) return;
    picked = index;
    elapsed = 0;
    schedule();
  }

  slots.forEach((slot, index) => {
    slot.addEventListener('click', () => interact(index), { signal });
    slot.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType === 'mouse') caption(index);
      },
      { signal },
    );
    slot.addEventListener('focus', () => caption(index), { signal });
  });
  inventory.addEventListener('pointerleave', () => caption(selected), {
    signal,
  });
  replay.addEventListener(
    'click',
    () => {
      if (root.hasAttribute('data-playing')) finish();
      else play();
    },
    { signal },
  );
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry) return;
    visible = entry.isIntersecting;
    if (visible && entry.target !== root) {
      observer.unobserve(entry.target);
      observer.observe(root);
    }
    schedule();
  });
  const resize = new ResizeObserver(measure);
  observer.observe(command.parentElement!);
  resize.observe(stage);
  document.addEventListener('visibilitychange', schedule, { signal });
  document.addEventListener(
    'astro:before-swap',
    ({ newDocument }) => {
      const next = newDocument.querySelector<HTMLElement>('neko-kit');
      if (!next) return;
      next.dataset.selected = String(selected);
      if (!landed) next.dataset.resume = String(elapsed);
    },
    { signal },
  );
  reduced.addEventListener(
    'change',
    () => {
      pop?.cancel();
      finish();
    },
    { signal },
  );
  if (
    reduced.matches ||
    (root.hasAttribute('data-selected') && !root.hasAttribute('data-resume'))
  ) {
    finish();
    select(Number(root.dataset.selected ?? -1));
  } else play(Number(root.dataset.resume ?? 0));
  return () => {
    observer.disconnect();
    resize.disconnect();
    controller.abort();
    cancelAnimationFrame(frame);
    pop?.cancel();
  };
}

customElements.define(
  'neko-kit',
  class extends HTMLElement {
    private dispose?: () => void;

    connectedCallback() {
      this.dispose = initializeKit(this);
    }

    disconnectedCallback() {
      this.dispose?.();
    }
  },
);
