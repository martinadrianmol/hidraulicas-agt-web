/* Hidráulicas AGT — interacciones y animaciones del sitio */
(() => {
  // ===== CONFIGURACIÓN DE PRODUCCIÓN =====
  // Endpoint del formulario (Formspree). Las solicitudes llegan a hidraulicasagtsas@gmail.com.
  // Panel: https://formspree.io/forms  ·  Vacío = envío por WhatsApp.
  const FORM_ENDPOINT = 'https://formspree.io/f/xdegqorz';
  const WHATSAPP_NUMBER = '573103331124';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $('#year').textContent = new Date().getFullYear();

  // Si una foto no carga, se oculta y queda el degradado de marca de fondo
  $$('img').forEach((img) => img.addEventListener('error', () => { img.style.visibility = 'hidden'; }));

  // ---------- Titular del hero: dividir en palabras ----------
  let wordIndex = 0;
  $$('[data-split] .split-line').forEach((line) => {
    const words = line.textContent.trim().split(/\s+/);
    line.innerHTML = words
      .map((w) => `<span class="split-word" style="--i:${wordIndex++}">${w}</span>`)
      .join(' ');
  });

  // ---------- Marquesina: duplicar contenido para bucle continuo ----------
  $$('[data-marquee]').forEach((track) => {
    [...track.children].forEach((li) => {
      const clone = li.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  });

  // ---------- Header, barra de progreso, parallax y tubería (un solo rAF) ----------
  const header = $('#site-header');
  const progress = $('#scroll-progress');
  const parallaxEls = reduceMotion ? [] : $$('[data-parallax]');
  const pipe = $('#pipe');
  const pipeFill = $('#pipe-fill');
  const pipeSteps = $$('.pipe-step');
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;

    header.classList.toggle('scrolled', y > 24);
    const menuOpen = $('#mobile-menu').dataset.open === 'true';
    header.classList.toggle('hidden-up', !menuOpen && y > 400 && y > lastY + 4);
    if (y < lastY - 4) header.classList.remove('hidden-up');
    lastY = y;

    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    parallaxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.parallax);
      el.style.transform = `translate3d(0, ${-offset}px, 0)`;
    });

    if (pipe && !reduceMotion) {
      const r = pipe.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      pipeFill.style.transform = `scaleY(${p})`;
      pipeSteps.forEach((step) => {
        const sr = step.getBoundingClientRect();
        const on = sr.top + 18 < vh * 0.6;
        step.classList.toggle('on', on);
        step.querySelector('.pipe-node').classList.toggle('on', on);
      });
    }
    ticking = false;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
  if (reduceMotion) $$('.pipe-step, .pipe-node').forEach((el) => el.classList.add('on'));

  // ---------- Menú móvil ----------
  const menuBtn = $('#menu-btn');
  const menu = $('#mobile-menu');
  const setMenu = (open) => {
    menu.dataset.open = String(open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) header.classList.remove('hidden-up');
  };
  menuBtn.addEventListener('click', () => setMenu(menu.dataset.open !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

  // ---------- Revelado al hacer scroll + contadores ----------
  const animateCount = (el) => {
    const target = el.dataset.fromYear
      ? new Date().getFullYear() - parseInt(el.dataset.fromYear, 10)
      : parseInt(el.dataset.count, 10);
    if (reduceMotion) { el.textContent = target; return; }
    const duration = 1600;
    const start = performance.now();
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = Math.round(easeOut(t) * target);
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };

  // Los elementos con clip-path (.reveal-clip) se observan a través de su contenedor:
  // un elemento recortado al 100% no tiene área visible y el observador nunca lo detectaría.
  const revealables = $$('.reveal, .reveal-clip');
  const targetOf = (el) => (el.classList.contains('reveal-clip') ? el.parentElement : el);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealables.filter((el) => targetOf(el) === entry.target).forEach((el) => {
          el.classList.add('is-visible');
          $$('[data-count]', el).forEach(animateCount);
        });
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    new Set(revealables.map(targetOf)).forEach((el) => io.observe(el));

    // Enlace activo en la navegación
    const links = $$('#site-header ul .nav-link');
    const sectionIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((l) => { const s = $(l.getAttribute('href')); if (s) sectionIO.observe(s); });
  } else {
    revealables.forEach((el) => el.classList.add('is-visible'));
  }

  // ---------- Pestañas Misión / Visión / Valores ----------
  const tabs = $$('.tab');
  const indicator = $('#tab-indicator');
  const moveIndicator = (tab) => {
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft - 4}px)`;
  };
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.classList.toggle('text-navy-900', on);
        t.classList.toggle('text-navy-500', !on);
        const panel = $(`#${t.getAttribute('aria-controls')}`);
        panel.hidden = !on;
        if (on && !reduceMotion) {
          panel.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
          );
        }
      });
      moveIndicator(tab);
    });
  });
  const initIndicator = () => moveIndicator($('.tab[aria-selected="true"]'));
  document.fonts?.ready.then(initIndicator);
  initIndicator();
  window.addEventListener('resize', initIndicator);

  // ---------- Pestañas de áreas de servicio ----------
  const svcTabs = $$('.svc-tab');
  const svcIndicator = $('#svc-indicator');
  const placeSvcIndicator = (tab) => {
    if (!tab) return;
    svcIndicator.style.width = `${tab.offsetWidth}px`;
    svcIndicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  };
  const showArea = (tab, { focus = false, scroll = false } = {}) => {
    svcTabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = $(`#${t.getAttribute('aria-controls')}`);
      const wasHidden = panel.hidden;
      panel.hidden = !on;
      if (on && wasHidden && !reduceMotion) {
        $$('.service-card', panel).forEach((card, i) => card.animate(
          [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
          { duration: 420, delay: i * 60, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' }
        ));
      }
    });
    placeSvcIndicator(tab);
    const strip = tab.closest('.overflow-x-auto');
    if (strip) strip.scrollTo({ left: Math.max(0, tab.offsetLeft - 24), behavior: reduceMotion ? 'auto' : 'smooth' });
    if (focus) tab.focus();
    if (scroll) $('#servicios').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  svcTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => showArea(tab));
    tab.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      showArea(svcTabs[(i + dir + svcTabs.length) % svcTabs.length], { focus: true });
    });
  });
  // Enlaces directos a un área: #obras, #espacio, #transito, #ambiental
  const openFromHash = () => {
    const tab = svcTabs.find((t) => `#${t.dataset.area}` === location.hash);
    if (tab) showArea(tab, { scroll: true });
  };
  $$('a[data-area-link]').forEach((a) => a.addEventListener('click', (e) => {
    const tab = svcTabs.find((t) => t.dataset.area === a.dataset.areaLink);
    if (!tab) return;
    e.preventDefault();
    showArea(tab, { scroll: true });
  }));
  window.addEventListener('hashchange', openFromHash);
  svcTabs.forEach((t) => { t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1; });
  const initSvc = () => placeSvcIndicator($('.svc-tab[aria-selected="true"]'));
  document.fonts?.ready.then(initSvc);
  initSvc();
  window.addEventListener('resize', initSvc);
  openFromHash();

  // ---------- Efectos de puntero (solo mouse) ----------
  if (finePointer && !reduceMotion) {
    // Foco de luz que sigue al cursor en las tarjetas de servicio
    $$('.service-card').forEach((card) => {
      const spot = $('.spotlight', card);
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
        spot.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });

    // Botones magnéticos
    $$('[data-magnetic]').forEach((btn) => {
      btn.style.transition = 'transform .4s cubic-bezier(0.23, 1, 0.32, 1), background-color .2s ease';
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.25;
        const y = (e.clientY - r.top - r.height / 2) * 0.35;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  // ---------- Formulario de contacto ----------
  const form = $('#contact-form');
  const status = $('#form-status');
  const btn = $('button[type="submit"]', form);

  const showStatus = (msg, ok) => {
    $('.status-text', status).textContent = msg;
    status.className = `flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${ok ? 'is-success bg-aqua-50 text-aqua-700' : 'bg-red-50 text-red-700'}`;
    if (!reduceMotion) {
      status.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 300, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
  };

  const validate = () => {
    let valid = true;
    $$('input:not([name="_gotcha"]), textarea, select', form).forEach((field) => {
      const err = field.type === 'checkbox'
        ? $(`[data-for="${field.name}"]`, form)
        : $('.field-error', field.parentElement);
      const ok = field.type === 'checkbox' ? field.checked : field.value.trim() !== '' && field.checkValidity();
      err?.classList.toggle('hidden', ok);
      field.setAttribute('aria-invalid', String(!ok));
      if (!ok) valid = false;
    });
    if (!valid && !reduceMotion) {
      $('#form-card').animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }],
        { duration: 320, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }
      );
    }
    return valid;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) {
      $('[aria-invalid="true"]', form)?.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));

    if (!FORM_ENDPOINT) {
      const text = encodeURIComponent(
        `Hola Hidráulicas AGT, quiero solicitar una cotización.\n\n` +
        `*Nombre:* ${data.nombre}\n*Correo:* ${data.email}\n*Teléfono:* ${data.telefono}\n*Servicio:* ${data.servicio}\n*Proyecto:* ${data.mensaje}`
      );
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, '_blank', 'noopener');
      showStatus('Abrimos WhatsApp con su solicitud lista para enviar.', true);
      form.reset();
      return;
    }

    btn.disabled = true;
    $('.btn-label', btn).textContent = 'Enviando…';
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          _subject: `Nueva solicitud web — ${data.servicio} — ${data.nombre}`,
          _replyto: data.email,
        }),
      });
      if (!res.ok) throw new Error();
      showStatus('¡Gracias! Recibimos su solicitud y le responderemos pronto. ¿Es urgente?', true);
      const wa = document.createElement('a');
      wa.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola Hidráulicas AGT, acabo de enviar una solicitud desde la web (${data.servicio}). Soy ${data.nombre}.`)}`;
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.className = 'ml-1 font-semibold underline';
      wa.textContent = 'Escríbanos por WhatsApp';
      $('.status-text', status).append(' ', wa);
      form.reset();
    } catch {
      showStatus('No pudimos enviar el formulario. Intente de nuevo o escríbanos por WhatsApp al 310 333 11 24.', false);
    } finally {
      btn.disabled = false;
      $('.btn-label', btn).textContent = 'Enviar solicitud';
    }
  });
})();
