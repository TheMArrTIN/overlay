/* Stream Overlay landing — interactions, liquid glass, feature tour, modal */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ======================================================================
     Liquid Glass — vanilla port of rdev/liquid-glass-react
     ====================================================================== */

  function initLiquidGlass() {
    const map = $('#lgMap');
    if (map && window.SC_GLASS_MAP) map.setAttribute('href', window.SC_GLASS_MAP);
    if (reduceMotion) return;

    const configs = {
      nav: { elasticity: 0.07, travel: 4 },
      btn: { elasticity: 0.22, travel: 6 },
      cta: { elasticity: 0.3, travel: 8 },
      chip: { elasticity: 0.18, travel: 6 },
      card: { elasticity: 0.05, travel: 3 }
    };

    $$('.lg').forEach(el => {
      const cfg = configs[el.dataset.lg] || configs.btn;
      const reset = () => {
        el.style.setProperty('--lg-tx', '0px');
        el.style.setProperty('--lg-ty', '0px');
        el.style.setProperty('--lg-sx', '1');
        el.style.setProperty('--lg-sy', '1');
        el.style.setProperty('--lg-angle', '135deg');
      };

      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = (e.clientX - cx) / (r.width / 2);
        const dy = (e.clientY - cy) / (r.height / 2);
        const edgeX = Math.max(0, Math.abs(e.clientX - cx) - r.width / 2);
        const edgeY = Math.max(0, Math.abs(e.clientY - cy) - r.height / 2);
        const fade = Math.max(0, 1 - Math.hypot(edgeX, edgeY) / 180);
        const k = cfg.elasticity * fade;

        el.style.setProperty('--lg-tx', `${(dx * cfg.travel * fade).toFixed(2)}px`);
        el.style.setProperty('--lg-ty', `${(dy * cfg.travel * fade).toFixed(2)}px`);
        el.style.setProperty('--lg-sx', (1 + Math.abs(dx) * k * 0.28 - Math.abs(dy) * k * 0.14).toFixed(3));
        el.style.setProperty('--lg-sy', (1 + Math.abs(dy) * k * 0.28 - Math.abs(dx) * k * 0.14).toFixed(3));
        el.style.setProperty('--lg-angle', `${(135 + dx * 38).toFixed(1)}deg`);
      });

      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointercancel', reset);
      el.addEventListener('pointerdown', () => el.classList.add('is-pressed'));
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => {
        el.addEventListener(ev, () => el.classList.remove('is-pressed'));
      });
    });
  }

  /* ======================================================================
     Header + mobile menu
     ====================================================================== */

  function initHeader() {
    const header = $('#siteHeader');
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const toggle = $('#menuToggle');
    const menu = $('#mobileMenu');
    const setOpen = open => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') setOpen(false);
    });
    document.addEventListener('pointerdown', e => {
      if (!menu.classList.contains('is-open')) return;
      if (!menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1023) setOpen(false);
    });
  }

  /* ======================================================================
     Feature tour (scroll-driven, sticky stage)
     ====================================================================== */

  function initTour() {
    const scenesData = window.SC_SCENES || [];
    if (!scenesData.length) return;

    const track = $('#tourTrack');
    const camera = $('#tourCamera');
    const glow = $('#tourGlow');
    const dots = $('#tourDots');
    const card = $('#tourCard');
    const cardInner = $('#tourCardInner');
    const indexEl = $('#tourIndex');
    const catEl = $('#tourCat');
    const titleEl = $('#tourTitle');
    const descEl = $('#tourDesc');
    const progressEl = $('#tourProgress');
    const total = scenesData.length;

    track.style.setProperty('--steps', total);
    camera.innerHTML = scenesData.map((s, i) =>
      `<div class="scene" data-scene="${i}">${s.html}</div>`
    ).join('');
    const scenes = $$('.scene', camera);

    dots.innerHTML = scenesData.map((s, i) =>
      `<button type="button" data-step="${i}" aria-label="${i + 1}. ${s.title}" title="${s.title}"></button>`
    ).join('');
    const dotButtons = $$('button', dots);

    let activeStep = -1;
    let ticking = false;

    const setCard = i => {
      const s = scenesData[i];
      indexEl.textContent = String(i + 1).padStart(2, '0');
      catEl.textContent = s.cat;
      titleEl.textContent = s.title;
      descEl.textContent = s.desc;
      cardInner.classList.remove('is-switching');
      void cardInner.offsetWidth;
      cardInner.classList.add('is-switching');
    };

    const update = () => {
      ticking = false;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      const p = scrolled / scrollable;
      const stepFloat = p * total;
      const idx = Math.min(total - 1, Math.floor(stepFloat));
      const stepProgress = idx === total - 1 ? Math.min(1, stepFloat - idx) : stepFloat - idx;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = Math.max(0.42, Math.min(1, (vw - 32) / 820));
      camera.style.setProperty('--cam-scale', scale.toFixed(3));
      camera.style.setProperty('--drift', `${((p - 0.5) * -26).toFixed(2)}px`);
      camera.style.top = vw <= 640 ? '35%' : vw <= 900 ? '39%' : '43%';

      glow.classList.toggle('is-left', idx % 2 === 0);
      glow.classList.toggle('is-right', idx % 2 === 1);

      progressEl.style.transform = `scaleX(${Math.max(0, Math.min(1, stepProgress)).toFixed(4)})`;

      if (idx !== activeStep) {
        activeStep = idx;
        scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === idx));
        dotButtons.forEach((b, i) => {
          b.classList.toggle('is-active', i === idx);
          b.setAttribute('aria-current', i === idx ? 'step' : 'false');
        });
        setCard(idx);
      }
    };

    const requestUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);

    dots.addEventListener('click', e => {
      const btn = e.target.closest('button[data-step]');
      if (!btn) return;
      const i = Number(btn.dataset.step);
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = track.offsetHeight - window.innerHeight;
      const target = trackTop + (i / total) * scrollable + 4;
      window.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    // keyboard arrows when the tour is in view
    document.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const rect = track.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.5 || rect.bottom < window.innerHeight * 0.5) return;
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const next = Math.max(0, Math.min(total - 1, activeStep + (e.key === 'ArrowRight' ? 1 : -1)));
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = track.offsetHeight - window.innerHeight;
      window.scrollTo({ top: trackTop + (next / total) * scrollable + 4, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    update();
  }

  /* ======================================================================
     Scroll reveal + card spotlight + reviews marquee
     ====================================================================== */

  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(el => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    items.forEach(el => io.observe(el));
  }

  function initSpotlights() {
    $$('.more-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  function initReviews() {
    const track = $('#reviewsTrack');
    if (!track) return;
    const originals = Array.from(track.children);
    originals.forEach(node => {
      const clone = node.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  }

  /* ======================================================================
     FAQ accordion
     ====================================================================== */

  function initFaq() {
    const items = $$('.faq-item');
    items.forEach(item => {
      item.addEventListener('toggle', () => {
        if (!item.open) return;
        items.forEach(other => {
          if (other !== item) other.open = false;
        });
      });
    });
  }

  /* ======================================================================
     Pricing comparison modal
     ====================================================================== */

  const COMPARE = [
    {
      group: 'Команда',
      rows: [
        ['Добавленные модераторы', ['1', '2', '5', 'Индивидуально']],
        ['Совместное управление эфиром', ['–', '✓', '✓', '✓']],
        ['Приглашение модераторов', ['–', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Оверлей',
      rows: [
        ['Активные элементы на холсте', ['До 25', 'До 50', 'До 100', 'Индивидуально']],
        ['Слои', ['2', '3', '5', 'Индивидуально']],
        ['Сохранённые оверлеи', ['3', '10', '30', 'Индивидуально']],
        ['Интерактивный редактор', ['✓', '✓', '✓', '✓']],
        ['История изменений', ['–', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Медиатека',
      rows: [
        ['Объём медиахранилища', ['100 МБ', '2 ГБ', '5 ГБ', 'Индивидуально']],
        ['Доступные типы контента', ['Изображения', 'Изображения, GIF', 'Все типы', 'Все типы']]
      ]
    },
    {
      group: 'TTS',
      rows: [
        ['Частота сообщений', ['1 раз в 3 мин', '1 раз в 10 сек', 'Без ограничений', 'Без ограничений']],
        ['Собственные голоса', ['–', '✓', '✓', '✓']],
        ['Настройка голосов пользователей', ['–', '–', '✓', '✓']],
        ['Готовые голоса', ['✓', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Донаты и монетизация',
      rows: [
        ['DonationAlerts, DonateX, DonatePay', ['✓', '✓', '✓', '✓']],
        ['Общая история донатов', ['✓', '✓', '✓', '✓']],
        ['Списки донатов', ['–', '✓', '✓', '✓']],
        ['Донатофон', ['–', '✓', '✓', '✓']],
        ['Аукцион', ['–', '✓', '✓', '✓']],
        ['Колесо аукциона', ['–', '–', '✓', '✓']]
      ]
    },
    {
      group: 'OBS и видео',
      rows: [
        ['OBS Plugin', ['–', '✓', '✓', '✓']],
        ['Предпросмотр эфира', ['–', '✓', '✓', '✓']],
        ['Приложение для игрового ПК', ['–', '–', '✓', '✓']],
        ['Передача веб-камеры между ПК', ['–', '–', '✓', '✓']],
        ['Облачный OBS', ['–', '–', '–', 'Индивидуально']],
        ['OBS Ninja', ['✓', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Виджеты',
      rows: [
        ['Виджеты', ['✓', '✓', '✓', '✓']],
        ['Чат', ['✓', '✓', '✓', '✓']],
        ['Счётчик зрителей', ['✓', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Бот и автоматизация',
      rows: [
        ['Бот', ['✓', '✓', '✓', '✓']],
        ['Команды', ['✓', '✓', '✓', '✓']],
        ['Модули', ['Базовые', 'Расширенные', 'Все', 'Все']],
        ['TTS через бота', ['–', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Статистика',
      rows: [
        ['Статистика текущего эфира', ['✓', '✓', '✓', '✓']],
        ['Статистика донатов', ['✓', '✓', '✓', '✓']],
        ['История стримов', ['7 дней', '30 дней', '90 дней', 'Без ограничений']],
        ['Статистика стримов', ['–', '✓', '✓', '✓']]
      ]
    },
    {
      group: 'Интерактив',
      rows: [
        ['Засмеялся – заплатил', ['–', '✓', '✓', '✓']],
        ['Аукцион', ['–', '✓', '✓', '✓']],
        ['Колесо аукциона', ['–', '–', '✓', '✓']]
      ]
    },
    {
      group: 'Новые возможности',
      rows: [
        ['Ранний доступ к новым функциям', ['–', '–', '✓', '✓']]
      ]
    }
  ];

  function renderCompareTable() {
    const body = $('#compareBody');
    if (!body) return;
    const cell = value => {
      if (value === '✓') return '<td class="yes">✓</td>';
      if (value === '–') return '<td class="no">–</td>';
      return `<td>${value}</td>`;
    };
    const rows = COMPARE.map(group => `
      <tr class="group-row"><td colspan="5">${group.group}</td></tr>
      ${group.rows.map(([label, values]) => `<tr><td>${label}</td>${values.map(cell).join('')}</tr>`).join('')}
    `).join('');
    body.innerHTML = `
      <table class="compare-table">
        <thead>
          <tr><th>Функция</th><th>Старт</th><th>Автор</th><th>Pro</th><th>Business</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  function initModal() {
    const modal = $('#compareModal');
    const openBtn = $('#compareOpen');
    if (!modal || !openBtn) return;
    let lastFocus = null;

    const open = () => {
      lastFocus = document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const closeBtn = $('.modal-close', modal);
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    };
    const close = () => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
    };

    openBtn.addEventListener('click', open);
    $$('[data-modal-close]', modal).forEach(el => el.addEventListener('click', close));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
      if (e.key === 'Tab' && modal.classList.contains('is-open')) {
        const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
          .filter(el => !el.disabled && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ======================================================================
     Boot
     ====================================================================== */

  function boot() {
    initLiquidGlass();
    initHeader();
    initTour();
    initReveal();
    initSpotlights();
    initReviews();
    initFaq();
    renderCompareTable();
    initModal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
