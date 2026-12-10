(() => {
  'use strict';

  const interests = document.getElementById('interests');
  const football = document.getElementById('football');
  const valorant = document.getElementById('valorant');
  const celebration = document.getElementById('celebration');
  const clip = document.getElementById('valorant-clip');
  const player = document.getElementById('clip-player');
  const closeClip = document.getElementById('close-clip');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let pinned = false;
  let hoverTimer;

  function showPlayer() {
    if (location.protocol === 'file:') {
      player.textContent = 'Use the YouTube link below to play the excerpt from this downloaded copy.';
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'Die For You by Grabbitz, VALORANT Champions 2021 excerpt';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    frame.src = 'https://www.youtube-nocookie.com/embed/h7MYJghRWt0?start=45&end=60&autoplay=1&mute=1&playsinline=1&rel=0';
    player.replaceChildren(frame);
  }

  function show(button, pin = false) {
    clearTimeout(hoverTimer);
    pinned = pin;
    if (button === active) return;
    active = button;
    const cheering = button === football;
    const watching = button === valorant;
    football.setAttribute('aria-expanded', String(cheering));
    celebration.setAttribute('aria-hidden', String(!cheering));
    valorant.setAttribute('aria-expanded', String(watching));
    clip.hidden = !watching;
    if (watching) showPlayer();
    else player.replaceChildren();
  }

  for (const button of [football, valorant]) {
    button.addEventListener('pointerenter', event => {
      clearTimeout(hoverTimer);
      if (event.pointerType === 'touch' || active === button) return;
      if (button === valorant && reduceMotion.matches) return;
      hoverTimer = setTimeout(() => show(button), button === football ? 0 : 180);
    });
    button.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    button.addEventListener('click', () => {
      if (active === button && pinned) show(null);
      else show(button, true);
    });
  }

  // Keep the player open as the pointer travels from the word to its controls.
  interests.addEventListener('pointerleave', () => {
    clearTimeout(hoverTimer);
    if (!pinned) show(null);
  });
  interests.addEventListener('focusout', event => {
    if (event.relatedTarget && !interests.contains(event.relatedTarget)) show(null);
  });
  document.addEventListener('pointerdown', event => {
    if (!interests.contains(event.target)) show(null);
  });
  function dismiss() {
    const trigger = active;
    show(null);
    trigger?.focus({preventScroll: true});
  }
  closeClip.addEventListener('click', dismiss);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) dismiss();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) show(null);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) show(null);
    }).observe(interests);
  }
})();
