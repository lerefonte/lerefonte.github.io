/* LeRefonte — interactions. Vanilla JS, no dependencies. */
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = window.LRF || {};

  /* Header state */
  const header = $('.site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  const toggle = $('.menu-toggle');
  const menu = $('#menu');
  if (toggle && menu) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      $('.menu-toggle__text', toggle).textContent = open ? 'Close' : 'Menu';
      menu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      if (open) $('a', menu).focus();
    };
    toggle.addEventListener('click', () => setOpen(menu.hidden));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); } });
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  }

  /* Image reveal on scroll */
  const reveals = $$('[data-reveal]');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('is-in'));

  /* Home: services index swaps the preview image */
  const preview = $('.svc-preview__img');
  if (preview) {
    let current = preview.src;
    $$('.svc-index__item').forEach((item) => {
      const activate = () => {
        $$('.svc-index__item.is-active').forEach((x) => x.classList.remove('is-active'));
        item.classList.add('is-active');
        const next = item.dataset.img;
        if (next === current) return;
        current = next;
        const pre = new Image();
        pre.src = next;
        preview.classList.add('is-swapping');
        const swap = () => { preview.src = next; preview.alt = ''; requestAnimationFrame(() => preview.classList.remove('is-swapping')); };
        pre.decode ? pre.decode().then(swap, swap) : (pre.onload = swap);
      };
      item.addEventListener('mouseenter', activate);
      item.addEventListener('focusin', activate);
    });
  }

  /* Approach: accessible tabs */
  $$('[data-tabs]').forEach((wrap) => {
    const tabs = $$('[role="tab"]', wrap);
    const progress = $('.approach__progress', wrap);
    const select = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (progress) progress.style.width = ((i + 1) / tabs.length) * 100 + '%';
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
  });

  /* Portfolio filters */
  const grid = $('.portfolio-grid');
  if (grid) {
    const cards = $$('.pcard', grid);
    const buttons = $$('.filters [data-filter]');
    const status = $('.filters__status');
    const empty = $('.filters__empty');
    const layoutCards = () => {
      let n = 0;
      cards.forEach((c) => { c.classList.remove('pos-1', 'pos-2', 'pos-3', 'pos-4'); if (!c.hidden) c.classList.add('pos-' + ((n++ % 4) + 1)); });
      return n;
    };
    const apply = (key, push) => {
      const run = () => {
        cards.forEach((c) => {
          const show = key === 'all' || c.dataset.cats.split(' ').includes(key);
          if (show && c.hidden) { c.classList.add('is-entering'); setTimeout(() => c.classList.remove('is-entering'), 700); }
          c.hidden = !show;
        });
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === key)));
        const count = layoutCards();
        const label = key === 'all' ? 'all categories' : $(`.filters [data-filter="${key}"]`).textContent;
        status.textContent = `Showing ${count} ${count === 1 ? 'project' : 'projects'} in ${label}`;
        empty.hidden = count > 0;
      };
      document.startViewTransition && !reduce ? document.startViewTransition(run) : run();
      if (push) {
        const url = new URL(location.href);
        key === 'all' ? url.searchParams.delete('category') : url.searchParams.set('category', key);
        history.replaceState(null, '', url);
      }
    };
    $$('[data-filter]').forEach((b) => b.addEventListener('click', () => apply(b.dataset.filter, true)));
    const initial = new URLSearchParams(location.search).get('category');
    layoutCards();
    if (initial && buttons.some((b) => b.dataset.filter === initial)) apply(initial, false);
  }

  /* Project gallery lightbox */
  const gallery = $('[data-gallery]');
  const box = $('.lightbox');
  if (gallery && box) {
    const items = $$('.gallery__open', gallery);
    const bImg = $('img', box);
    const bCap = $('figcaption', box);
    let i = 0, last = null;
    const show = (n) => {
      i = (n + items.length) % items.length;
      const inner = $('img', items[i]);
      bImg.src = items[i].dataset.full;
      bImg.alt = inner.alt;
      bCap.textContent = `${inner.alt}  (${i + 1} of ${items.length})`;
    };
    const open = (n) => { last = document.activeElement; show(n); box.hidden = false; document.body.classList.add('lightbox-open'); $('.lightbox__close', box).focus(); };
    const close = () => { box.hidden = true; document.body.classList.remove('lightbox-open'); last && last.focus(); };
    items.forEach((b, n) => b.addEventListener('click', () => open(n)));
    $('.lightbox__close', box).addEventListener('click', close);
    $('.lightbox__prev', box).addEventListener('click', () => show(i - 1));
    $('.lightbox__next', box).addEventListener('click', () => show(i + 1));
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'Tab') { // keep focus inside the dialog
        const f = $$('button', box); const first = f[0], lastB = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastB.focus(); }
        else if (!e.shiftKey && document.activeElement === lastB) { e.preventDefault(); first.focus(); }
      }
    });
    let x0 = null; // swipe on touch screens
    box.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    box.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
  }

  /* Enquiry form */
  const form = $('[data-enquiry]');
  if (form) {
    const params = new URLSearchParams(location.search);
    const preType = params.get('type');
    if (preType) {
      const sel = $('#f-type');
      const match = [...sel.options].find((o) => o.text.toLowerCase().includes(preType.toLowerCase().split(' ')[0]));
      if (match) sel.value = match.value;
    }
    const date = $('#f-date');
    if (date) date.min = new Date().toISOString().slice(0, 10);

    const rules = {
      name: (v) => (v.trim().length >= 2 ? '' : 'Enter your name.'),
      phone: (v) => (v.replace(/\D/g, '').length >= 10 ? '' : 'Enter a phone number with at least 10 digits.'),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter an email address, like name@example.com.'),
      type: (v) => (v ? '' : 'Choose the type of project.'),
    };
    const check = (name) => {
      const el = form.elements[name];
      const msg = rules[name](el.value);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      const err = $('#e-' + name);
      if (err) { err.textContent = msg; el.setAttribute('aria-describedby', 'e-' + name); }
      return !msg;
    };
    Object.keys(rules).forEach((n) => form.elements[n].addEventListener('blur', () => form.elements[n].value && check(n)));

    const compose = (d) => [
      'New enquiry from lerefonte.com',
      '',
      `Name: ${d.name}`,
      `Phone: ${d.phone}`,
      `Email: ${d.email}`,
      d.location && `Location: ${d.location}`,
      `Project: ${d.type}`,
      d.budget && `Budget: ${d.budget}`,
      d.consultation ? `Consultation: yes${d.date ? ', ' + d.date : ''}${d.slot ? ', ' + d.slot : ''}` : 'Consultation: not now',
      d.description && `\n${d.description}`,
    ].filter(Boolean).join('\n');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = Object.keys(rules).map(check).every(Boolean);
      if (!ok) { const bad = $('[aria-invalid="true"]', form); bad && bad.focus(); return; }
      const d = Object.fromEntries(new FormData(form));
      const text = compose(d);
      const wa = `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`;
      const mail = `mailto:${cfg.email}?subject=${encodeURIComponent('Project enquiry: ' + d.type)}&body=${encodeURIComponent(text)}`;
      const done = $('.enquiry__done', form);
      $('[data-wa-fallback]', form).href = wa;
      $('[data-mail-fallback]', form).href = mail;
      const btn = $('button[type="submit"]', form);
      btn.disabled = true;

      if (cfg.formEndpoint) {
        try {
          const r = await fetch(cfg.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...d, _subject: 'Website enquiry' }) });
          if (!r.ok) throw new Error(r.status);
          $('h3', done).textContent = 'Thank you. Your enquiry has been sent.';
          $('p', done).innerHTML = 'We reply within one working day. For anything urgent, <a href="' + wa + '" target="_blank" rel="noopener">message us on WhatsApp</a>.';
          form.reset();
        } catch {
          $('h3', done).textContent = 'The enquiry could not be sent from the website.';
          $('p', done).innerHTML = 'Your details are still here. <a href="' + wa + '" target="_blank" rel="noopener">Send them on WhatsApp</a> or <a href="' + mail + '">by email</a> instead.';
        }
      } else {
        window.open(wa, '_blank', 'noopener');
      }
      done.hidden = false;
      done.focus();
      btn.disabled = false;
    });
  }
})();
