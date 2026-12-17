const root = document.documentElement;
const theme = document.querySelector('#theme');
const toggle = document.querySelector('#toggle');
const links = document.querySelector('#links');

const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

// Pull a local patch of the background grid toward the pointer. The rest stays put.
function setupParticles(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const spacing = 26;
  const radius = 225;
  let width, height, color;
  let frame = 0, lastTime = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let strength = 0, hovering = false;

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = lastTime = strength = 0;
    hovering = false;
    canvas.classList.remove('active');
    canvas.width = canvas.height = 0;
  }

  function draw(time) {
    frame = 0;
    const elapsed = Math.min(50, time - lastTime);
    lastTime = time;
    const follow = 1 - Math.exp(-elapsed / 72);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    strength += (Number(hovering) - strength) * (1 - Math.exp(-elapsed / 110));
    if (!hovering && strength < .005) return reset();

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = .8;
    ctx.globalAlpha = .11 * strength;
    for (const r of [56, 116]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    // Batch the static dots and draw the displaced dots with a soft falloff.
    const base = new Path2D();
    for (let row = spacing / 2; row < height + spacing; row += spacing) {
      for (let col = width / 2 % spacing - spacing; col < width + spacing; col += spacing) {
        const dx = x - col, dy = y - row;
        const weight = 1 - (dx * dx + dy * dy) / (radius * radius);
        if (weight <= 0) {
          base.moveTo(col + 1, row);
          base.arc(col, row, 1, 0, 2 * Math.PI);
          continue;
        }
        const pull = weight ** 3 * strength;
        ctx.globalAlpha = .12 + .5 * pull;
        ctx.beginPath();
        ctx.arc(col + dx * .42 * pull, row + dy * .42 * pull, 1 + pull, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = .12;
    ctx.fill(base);
    if (!hovering || strength < .995 || Math.hypot(targetX - x, targetY - y) > .1) requestDraw();
  }

  function leave() {
    if (!hovering) return;
    hovering = false;
    requestDraw();
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !pointerMotion.matches) return;
    targetX = event.clientX;
    targetY = event.clientY;
    if (!strength) {
      x = targetX;
      y = targetY;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      color = getComputedStyle(canvas).color;
      canvas.classList.add('active');
    }
    hovering = true;
    requestDraw();
  }, { passive: true });
  root.addEventListener('pointerleave', leave);
  window.addEventListener('blur', leave);
  window.addEventListener('resize', reset);
  document.addEventListener('visibilitychange', reset);
  pointerMotion.addEventListener('change', reset);
  new MutationObserver(reset).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
}
setupParticles(document.querySelector('.particle-grid'));

// Continue the effect over the opaque About panel by sampling the two SVG paths.
function setupTrajectory(svg) {
  const dots = [];
  for (const path of svg.querySelectorAll('defs path[pathLength]')) {
    const length = path.getTotalLength();
    for (let s = 12; s < length; s += 15) {
      const { x, y } = path.getPointAtLength(s);
      const dot = document.createElementNS(svg.namespaceURI, 'circle');
      dot.setAttribute('class', 'solid trajectory-dot');
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', 2);
      svg.append(dot);
      dots.push({ dot, x, y });
    }
  }
  function release() {
    for (const { dot } of dots) dot.removeAttribute('style');
  }
  svg.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !pointerMotion.matches) return;
    const cursor = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    for (const { dot, x, y } of dots) {
      const dx = cursor.x - x, dy = cursor.y - y;
      const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 85);
      dot.style.opacity = pull;
      dot.style.transform = `translate(${dx * pull * .7}px, ${dy * pull * .7}px)`;
    }
  });
  svg.addEventListener('pointerleave', release);
  pointerMotion.addEventListener('change', release);
}
const diagram = document.querySelector('.intro .schematic');
// A hidden SVG has zero-length paths when the offline preview opens on All papers.
if (diagram) diagram.addEventListener('pointerenter', () => setupTrajectory(diagram), { once: true });

function setTheme(light) {
  root.dataset.theme = light ? 'light' : 'dark';
  theme.setAttribute('aria-pressed', light);
}
theme.hidden = toggle.hidden = false;
setTheme(root.dataset.theme === 'light');
systemTheme.addEventListener('change', event => {
  if (!savedTheme) setTheme(!event.matches);
});
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme !== 'light');
  savedTheme = root.dataset.theme;
  try { localStorage.setItem('theme', savedTheme); } catch {}
});

function setMenu(open) {
  toggle.setAttribute('aria-expanded', open);
  links.classList.toggle('open', open);
}
toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.querySelector('.header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});

const nav = [...document.querySelectorAll('.links a[href^="#"], .years a')];
const sections = nav.map(link => document.querySelector(link.hash));
function highlight() {
  let current = 0;
  const threshold = Math.min(150, innerHeight / 3);
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= threshold) current = index;
  });
  if (scrollY + innerHeight >= root.scrollHeight - 2) {
    // Several short sections may share the last possible scroll position.
    const target = nav.findIndex(link => link.hash === location.hash);
    current = target >= 0 && sections[target].getBoundingClientRect().top > 0
      ? target : sections.length - 1;
  }
  if (nav[current].hasAttribute('aria-current')) return;
  nav.forEach(link => link.removeAttribute('aria-current'));
  nav[current].setAttribute('aria-current', 'location');
}
if (nav.length) {
  highlight();
  window.addEventListener('scroll', highlight, { passive: true });
  window.addEventListener('hashchange', highlight);
  window.addEventListener('resize', highlight);
  window.addEventListener('load', highlight);
}

// One clock drives all eight slices. Stop it off screen and during manual input.
function setupComparison(box) {
  const grid = box.querySelector('.preview');
  const playback = box.querySelector('.playback');
  const slider = box.querySelector('input[type=range]');
  const details = box.querySelector('input[type=checkbox]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // An enlarged copy inherits the thumbnail's play or pause state.
  let playing = playback.hidden ? !reduced.matches : playback.classList.contains('playing');
  let visible = !('IntersectionObserver' in window);
  let frame, lastTime, drag, moved;
  let phase = Math.acos(1 - slider.valueAsNumber / 50);

  function draw(percent) {
    box.style.setProperty('--split', percent + '%');
    slider.value = percent;
  }

  function tick(now) {
    if (lastTime) phase += Math.min(now - lastTime, 60) * Math.PI / 3100;
    lastTime = now;
    draw(50 - 50 * Math.cos(phase));
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    lastTime = 0;
    playback.classList.toggle('playing', playing);
    playback.setAttribute('aria-label', playing ? 'Pause comparison' : 'Play comparison');
    if (playing && visible) frame = requestAnimationFrame(tick);
  }

  function seek(value) {
    const percent = Math.max(0, Math.min(value, 100));
    if (playing) {
      playing = false;
      update();
    }
    phase = Math.acos(1 - percent / 50);
    draw(percent);
  }

  playback.hidden = false;
  playback.addEventListener('click', () => {
    playing = !playing;
    update();
  });
  slider.addEventListener('input', () => seek(slider.valueAsNumber));
  details.addEventListener('change', () => {
    for (const img of grid.querySelectorAll('img')) {
      const previous = img.src;
      img.src = img.dataset.detail;
      img.dataset.detail = previous;
    }
  });

  // Measure against the slice where the gesture began, even across a column boundary.
  grid.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    const slice = event.target.closest('.slice');
    if (!slice) return;
    drag = { x: event.clientX, rect: slice.getBoundingClientRect() };
    grid.setPointerCapture(event.pointerId);
    if (!grid.hasAttribute('href')) seek(100 * (event.clientX - drag.rect.left) / drag.rect.width);
  });
  grid.addEventListener('pointermove', event => {
    if (!drag || !grid.hasPointerCapture(event.pointerId)) return;
    if (!moved && Math.abs(event.clientX - drag.x) < 4) return;
    moved = true;
    seek(100 * (event.clientX - drag.rect.left) / drag.rect.width);
  });
  grid.addEventListener('lostpointercapture', () => { drag = null; });
  grid.addEventListener('click', event => {
    if (moved && event.detail) event.preventDefault();
  });

  function motionChanged() {
    playing = !reduced.matches;
    update();
  }
  reduced.addEventListener('change', motionChanged);
  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(box);
  }
  update();
  return () => {
    observer?.disconnect();
    reduced.removeEventListener('change', motionChanged);
    cancelAnimationFrame(frame);
  };
}

const dialog = document.querySelector('#figure');
document.querySelectorAll('.comparison').forEach(setupComparison);
if (dialog.showModal) {
  const image = dialog.querySelector('img');
  document.querySelectorAll('.preview').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const title = link.closest('.paper').querySelector('h3').textContent;
      dialog.querySelector('strong').textContent = title;
      const comparison = link.closest('.comparison');
      if (comparison) {
        const viewer = comparison.cloneNode(true);
        const grid = viewer.querySelector('.preview');
        grid.removeAttribute('href');
        grid.setAttribute('role', 'img');
        grid.setAttribute('aria-label', viewer.querySelector('.compare-caption').textContent);
        image.hidden = true;
        dialog.append(viewer);
        const dispose = setupComparison(viewer);
        dialog.addEventListener('close', () => {
          dispose();
          viewer.remove();
          image.hidden = false;
        }, { once: true });
        dialog.showModal();
        return;
      }
      image.alt = title;
      // Some file viewers can only read the inline preview.
      image.onerror = () => {
        image.onerror = null;
        image.src = link.querySelector('img').src;
      };
      image.src = link.href;
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    image.onerror = null;
    image.removeAttribute('src');
  });
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      reveal.unobserve(entry.target);
    }
  });
  document.querySelectorAll('main section').forEach(section => reveal.observe(section));
}
