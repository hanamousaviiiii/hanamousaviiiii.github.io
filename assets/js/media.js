/* hana.aistudio — portfolio tabs + lightbox (images / click-to-play videos) */
(() => {
  const d = document;
  d.querySelectorAll('[data-media]').forEach(root => {
    const tabs = [...root.querySelectorAll('[role=tab]')], ink = root.querySelector('.m-ink');
    const place = () => { const t = tabs.find(x => x.getAttribute('aria-selected') === 'true'); if (!t || !ink) return;
      const pr = t.parentElement.getBoundingClientRect(), r = t.getBoundingClientRect();
      ink.style.width = r.width + 'px'; ink.style.transform = `translateX(${(r.left - pr.left + t.parentElement.scrollLeft).toFixed(1)}px)`; };
    const sel = (t, focus) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        const p = d.getElementById(x.getAttribute('aria-controls')); if (p) { p.hidden = !on; if (on) { p.classList.remove('show'); void p.offsetWidth; p.classList.add('show'); } } });
      if (focus) t.focus(); place();
      t.scrollIntoView && t.parentElement.scrollWidth > t.parentElement.clientWidth && t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => sel(t));
      t.addEventListener('keydown', e => {
        // RTL: ArrowLeft moves to the next tab
        const k = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (!k) return;
        e.preventDefault(); sel(tabs[(i + k + tabs.length) % tabs.length], true);
      });
    });
    addEventListener('resize', place); addEventListener('load', place); setTimeout(place, 300); place();
  });

  // lightbox
  let lb, stage, lastFocus;
  function build() {
    lb = d.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'نمایش نمونه‌کار'); lb.hidden = true;
    lb.innerHTML = '<div class="lb-bg" data-close></div><div class="lb-box"><div class="lb-stage"></div><button type="button" class="lb-x glass" data-close aria-label="بستن"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>';
    d.body.appendChild(lb); stage = lb.querySelector('.lb-stage');
    lb.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    d.addEventListener('keydown', e => { if (!lb.hidden && e.key === 'Escape') close(); });
  }
  function open(btn) {
    if (!lb) build(); lastFocus = btn; stage.innerHTML = ''; stage.classList.remove('zoom');
    const src = btn.dataset.src;
    if (btn.dataset.lb === 'video') {
      // video inside a relative wrapper: loading spinner, center play button (when autoplay is blocked), error banner
      const wrap = d.createElement('div'); wrap.className = 'lb-vwrap is-loading';
      const v = d.createElement('video'); v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto';
      if (btn.dataset.poster) v.poster = btn.dataset.poster; v.src = src;
      const spin = d.createElement('div'); spin.className = 'lb-spin'; spin.setAttribute('aria-hidden', 'true');
      const play = d.createElement('button'); play.type = 'button'; play.className = 'lb-play'; play.setAttribute('aria-label', 'پخش ویدیو'); play.hidden = true;
      play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
      const err = d.createElement('div'); err.className = 'lb-err glass'; err.hidden = true; err.setAttribute('role', 'alert');
      err.innerHTML = '<p>ویدیو بارگذاری نشد</p><div class="lb-err-btns"><button type="button" class="lb-retry">تلاش دوباره</button><a class="lb-direct" target="_blank" rel="noopener">باز کردن ویدیو</a></div>';
      err.querySelector('.lb-direct').href = src;
      wrap.append(v, spin, play, err); stage.appendChild(wrap);

      let started = false, failed = false;
      const showSpin = () => { if (!failed) { spin.hidden = false; wrap.classList.add('is-loading'); } };
      const hideSpin = () => { spin.hidden = true; wrap.classList.remove('is-loading'); };
      const showPlay = () => { if (!failed && v.paused) play.hidden = false; };
      const hidePlay = () => { play.hidden = true; };
      const tryPlay = () => { const p = v.play(); if (p && p.catch) p.catch(() => { if (!failed && v.paused) { hideSpin(); showPlay(); } }); };

      v.addEventListener('loadstart', showSpin);
      v.addEventListener('waiting', showSpin);
      v.addEventListener('loadeddata', hideSpin);
      v.addEventListener('canplay', () => { hideSpin(); if (!started && v.paused) showPlay(); });
      v.addEventListener('playing', () => { started = true; hideSpin(); hidePlay(); });
      v.addEventListener('pause', () => { if (!started) showPlay(); });
      v.addEventListener('ended', hideSpin);
      v.addEventListener('error', () => { if (v.dataset.closed || !v.getAttribute('src')) return; failed = true; hideSpin(); hidePlay(); err.hidden = false; wrap.classList.add('has-error'); });
      play.addEventListener('click', () => { hidePlay(); tryPlay(); });
      err.querySelector('.lb-retry').addEventListener('click', () => {
        failed = false; started = false; err.hidden = true; wrap.classList.remove('has-error'); showSpin();
        v.load(); tryPlay();
      });
      tryPlay();
    } else { const im = d.createElement('img'); im.src = src; im.alt = btn.getAttribute('aria-label') || ''; im.title = 'برای دیدن در اندازه‌ی کامل بزنید'; im.addEventListener('click', () => { stage.classList.toggle('zoom'); stage.scrollTop = 0; }); stage.appendChild(im); }
    lb.hidden = false; d.documentElement.classList.add('lb-open');
    requestAnimationFrame(() => lb.classList.add('on')); lb.querySelector('.lb-x').focus();
  }
  function close() {
    const v = stage.querySelector('video'); if (v) { v.dataset.closed = '1'; v.pause(); v.removeAttribute('src'); v.querySelectorAll('source').forEach(x => x.remove()); v.load(); }
    stage.querySelectorAll('video').forEach(x => { x.onerror = null; });
    lb.classList.remove('on'); d.documentElement.classList.remove('lb-open');
    setTimeout(() => { lb.hidden = true; stage.innerHTML = ''; }, 250); lastFocus && lastFocus.focus();
  }
  d.addEventListener('click', e => { const b = e.target.closest('.m-tile[data-lb]'); if (b) { e.preventDefault(); open(b); } });
})();
