(() => {
  'use strict';
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 690px)');
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('#nav');
  const navLinks = [...nav.querySelectorAll('a')];
  const heroImage = document.querySelector('.hero-image');
  const hero = document.querySelector('.hero');
  root.classList.add('js');

  function setMenu(open) {
    nav.inert = mobile.matches && !open;
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  setMenu(false);
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open) navLinks[0].focus();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.menu, #nav') || event.target.closest('#nav a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.menu, #nav')) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));

  function animate(element, frames, duration, delay = 0) {
    if (motion.matches || typeof element.animate !== 'function') return;
    element.animate(frames, { duration, delay, easing: 'cubic-bezier(.16,.74,.23,1)', fill: 'backwards' });
  }
  const entrance = [
    { opacity: 0, transform: 'translateY(19px)' },
    { opacity: 1, transform: 'translateY(0)' }
  ];
  animate(document.querySelector('.hero-copy .kicker'), entrance, 420);
  // A fotografia entra em seu próprio plano, enquanto a chamada já está disponível.
  animate(heroImage.querySelector('img'), [
    { scale: '1.065', opacity: .6 },
    { scale: '1', opacity: 1 }
  ], 1050);
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        if (target.matches('figure')) {
          animate(target, [
            { clipPath: 'inset(0 0 14% 0 round 30px)', translate: '0 18px' },
            { clipPath: 'inset(0 0 0 0 round 0)', translate: '0 0' }
          ], 850);
          animate(target.querySelector('img'), [{scale:'1.04'}, {scale:'1'}], 950);
        } else {
          const row = target.parentElement;
          const delay = target.matches('.shop, .proof-grid > div')
            ? [...row.children].indexOf(target) * 60 : 0;
          animate(target, entrance, 650, delay);
        }
        reveal.unobserve(target);
      }
    }, { threshold: .10 });
    document.querySelectorAll('.rise, .proof-grid > div').forEach(el => reveal.observe(el));
  }
  const desktopStory = window.matchMedia('(min-width: 901px)');
  const steps = [...document.querySelectorAll('.process-step')];
  const photos = [...document.querySelectorAll('.stage-img')];
  const caption = document.querySelector('.current-stage');
  let activeStep = -1;
  let previousScroll = window.scrollY;
  let manualScroll = null;

  function expandStep(step, open) {
    const control = step.querySelector('.step-button');
    const body = step.querySelector('.step-body');
    control.setAttribute('aria-expanded', String(open));
    body.classList.toggle('collapsed', !open);
    body.inert = !open;
    body.setAttribute('aria-hidden', String(!open));
  }
  function showStep(index) {
    activeStep = index;
    steps.forEach((step, i) => {
      const selected = i === index;
      step.classList.toggle('selected', selected);
      photos[i].classList.toggle('selected', selected);
      photos[i].setAttribute('aria-hidden', String(!selected));
      expandStep(step, selected);
    });
    caption.textContent = steps[index].querySelector('.step-button').textContent.trim();
  }
  steps.forEach((step, index) => {
    const control = step.querySelector('.step-button');
    control.addEventListener('click', () => {
      manualScroll = window.scrollY;
      if (index === activeStep && control.getAttribute('aria-expanded') === 'true') {
        expandStep(step, false);
      } else {
        showStep(index);
      }
    });
  });
  showStep(0);
  desktopStory.addEventListener('change', () => {
    manualScroll = null;
    showStep(activeStep);
    requestTick();
  });
  function followStory(y) {
    if (!desktopStory.matches || Math.abs(y - previousScroll) < 1) return;
    previousScroll = y;
    if (manualScroll !== null && Math.abs(manualScroll - y) < 60) return;
    manualScroll = null;
    const line = window.innerHeight * .49;
    let next = 0;
    steps.forEach((step, i) => {
      if (step.getBoundingClientRect().top <= line) next = i;
    });
    if (next !== activeStep) showStep(next);
  }

  const scene = document.querySelector('.product-scene');
  const selectors = [...document.querySelectorAll('[data-product]')];
  const labels = [...document.querySelectorAll('.picks button')];
  const spots = [...scene.querySelectorAll('.hotspot')];
  const description = document.querySelector('.product-description');
  function selectProduct(index) {
    const button = labels[index];
    const spot = getComputedStyle(spots[index]);
    scene.style.setProperty('--spot-x', spot.getPropertyValue('--x'));
    scene.style.setProperty('--spot-y', spot.getPropertyValue('--y'));
    scene.classList.add('has-selection');
    selectors.forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.product) === index)));
    description.textContent = button.dataset.description;
    animate(description, [{opacity:.35,translate:'0 4px'}, {opacity:1,translate:'0 0'}], 220);
  }
  selectors.forEach(control => {
    control.addEventListener('click', () => selectProduct(Number(control.dataset.product)));
    control.addEventListener('keydown', event => {
      const direction = { ArrowLeft:-1, ArrowRight:1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      const index = (Number(control.dataset.product) + direction + labels.length) % labels.length;
      const group = control.classList.contains('hotspot') ? spots : labels;
      group[index].focus();
      selectProduct(index);
    });
  });
  motion.addEventListener('change', () => {
    if (motion.matches && document.getAnimations) document.getAnimations().forEach(animation => animation.cancel());
    requestTick();
  });

  let frame = 0;
  const sections = navLinks.map(link => document.querySelector(link.hash));
  function paintScroll() {
    frame = 0;
    const y = Math.max(0, window.scrollY);
    followStory(y);
    const scrollRange = root.scrollHeight - window.innerHeight;
    root.style.setProperty('--progress', String(scrollRange ? Math.min(1, y / scrollRange) : 0));
    if (y <= hero.offsetHeight && !mobile.matches && !motion.matches) {
      heroImage.style.setProperty('--shift', Math.min(heroImage.clientHeight * .028, y * .11) + 'px');
    }
    let active = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * .42) active = i;
    });
    navLinks.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function requestTick() {
    if (!frame) frame = requestAnimationFrame(paintScroll);
  }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick, { passive: true });
  requestTick();
})();
