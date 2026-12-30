/* Макссофт — единый интерактивный движок для 4 реальных экранов и 3 вариантов дизайна.
   Также предоставляет детерминированный API window.MAXSOFT_DEMO для рендера 60fps видео. */
(function () {
  const html = document.documentElement;
  const app = document.getElementById('us-app');
  const mainScroll = document.getElementById('main-scroll');
  const ctxKb = document.getElementById('ctx-kb');
  const ctxAdmin = document.getElementById('ctx-admin');
  const barCrumbs = document.getElementById('bar-crumbs');
  const barTools = document.getElementById('bar-tools');

  const DESIGN_NAMES = { contour: 'Контур', gran: 'Грань', sreda: 'Среда', vitrina: 'Витрина' };
  const STATE = {
    design: 'contour',
    screen: 'home',
    theme: 'light',
    hdMode: 'table', // 'table' | 'kanban'
    hdView: 'queue', // 'queue' | 'detail'
    hdTab: 'mine',
    ticketStatus: 'working',
    routeZoom: 1,
    routeSelected: { kind: 'node', id: 'working' },
    routeFireEdge: null,
    videoPlaying: false,
    videoPct: 38,
  };

  /* ===== ДАННЫЕ ОБРАЩЕНИЙ (синтетические, на основе реального канона) ===== */
  const TICKETS = [
    { id: 2184, subject: 'Не проходит проверка контрагента в МаксУчёт 2.4', company: 'ООО «Северный ветер»', stage: 'working', status: 'В работе', assignee: 'Лебедева М. О.', updated: 'сегодня, 10:42', tab: ['all', 'mine'] },
    { id: 2179, subject: 'Остатки из Excel загрузились с ошибкой в МаксСклад', company: 'ООО «Северный ветер»', stage: 'waiting', status: 'Ждём ответа клиента', assignee: 'Лебедева М. О.', updated: 'вчера, 18:05', tab: ['all', 'mine', 'waiting'] },
    { id: 2183, subject: 'После обновления не печатается чек на МаксКасса 3.1', company: 'АО «Прогресс-Фарм»', stage: 'new', status: 'Новое', assignee: 'Не назначен', updated: 'сегодня, 09:58', tab: ['all', 'unassigned'] },
    { id: 2181, subject: 'Не приходит письмо со ссылкой для входа в портал', company: 'ООО «Зелёный двор»', stage: 'working', status: 'В работе', assignee: 'Крылов Д. П.', updated: 'сегодня, 09:12', tab: ['all', 'mine'] },
    { id: 2176, subject: 'Продлить лицензию на пять рабочих мест', company: 'ООО «Кузнецов и партнёры»', stage: 'review', status: 'Проверка решения', assignee: 'Захарова Е. В.', updated: 'вчера, 16:30', tab: ['all', 'mine', 'review'] },
    { id: 2174, subject: 'Нужна выгрузка реестра для налоговой за третий квартал', company: 'ТД «Уральские промыслы»', stage: 'new', status: 'Новое', assignee: 'Не назначен', updated: 'вчера, 12:47', tab: ['all', 'unassigned'] },
    { id: 2160, subject: 'Как добавить второго кассира в смену', company: 'ООО «Северный ветер»', stage: 'closed', status: 'Закрыто', assignee: 'Сорокин И. А.', updated: '12 окт, 15:20', tab: ['all'] },
  ];

  const STAGE_META = {
    new: { label: 'Новое', icon: 'inbox', cls: 'ms-status--new', step: 1 },
    working: { label: 'В работе', icon: 'play', cls: 'ms-status--working', step: 3 },
    waiting: { label: 'Ждём ответа клиента', icon: 'hourglass', cls: 'ms-status--waiting', step: 3 },
    review: { label: 'Проверка решения', icon: 'list-checks', cls: 'ms-status--review', step: 4 },
    closed: { label: 'Закрыто', icon: 'check', cls: 'ms-status--closed', step: 5 },
  };

  /* ===== ДАННЫЕ КОНСТРУКТОРА МАРШРУТОВ (чистая сетка 776×356, ноль наложений и обрезаний) ===== */
  const ROUTE_NODES = [
    { id: 'new', name: 'Новое', clientName: 'Новое', stage: 'Создано', family: 'new', icon: 'inbox', count: 2, start: true, x: 12, y: 58 },
    { id: 'approval', name: 'На согласовании', clientName: 'Ждёт согласования', stage: 'Ожидание', family: 'waiting', icon: 'hourglass', count: 1, x: 12, y: 266 },
    { id: 'working', name: 'В работе', clientName: 'В работе у поддержки', stage: 'В работе', family: 'working', icon: 'play', count: 4, x: 281, y: 58 },
    { id: 'waiting', name: 'Ждём ответа клиента', clientName: 'Ждём вашего ответа', stage: 'Ожидание', family: 'waiting', icon: 'hourglass', count: 2, x: 281, y: 266 },
    { id: 'review', name: 'Проверка решения', clientName: 'Подтвердите решение', stage: 'Проверка', family: 'review', icon: 'list-checks', count: 3, x: 550, y: 58 },
    { id: 'closed', name: 'Закрыто', clientName: 'Закрыто', stage: 'Закрыто', family: 'closed', icon: 'check', count: 0, x: 550, y: 266 },
  ];

  const ROUTE_EDGES = [
    { id: 'e-take', from: 'new', to: 'working', kind: 'manual', label: 'Взять в работу', roles: 'Инженер поддержки', family: 'working', path: 'M 226 82 C 246 40, 261 40, 277 82', lx: 254, ly: 22 },
    { id: 'e-appr', from: 'new', to: 'approval', kind: 'manual', label: 'На согласование', roles: 'Администратор компании', family: 'waiting', path: 'M 102 114 C 102 176, 102 204, 102 262', lx: 102, ly: 188 },
    { id: 'e-appr-ok', from: 'approval', to: 'working', kind: 'manual', label: 'Согласовано', roles: 'Администратор компании', family: 'working', path: 'M 226 284 C 258 252, 253 124, 277 96', lx: 236, ly: 148 },
    { id: 'e-ask', from: 'working', to: 'waiting', kind: 'manual', label: 'Уточнение', roles: 'Инженер поддержки', family: 'waiting', path: 'M 346 114 C 334 174, 334 206, 346 262', lx: 332, ly: 216 },
    { id: 'e-reply', from: 'waiting', to: 'working', kind: 'auto', label: 'Ответ клиента', roles: 'Автоматически по событию', family: 'working', path: 'M 430 262 C 442 206, 442 174, 430 114', lx: 462, ly: 160 },
    { id: 'e-rev', from: 'working', to: 'review', kind: 'manual', label: 'На проверку', roles: 'Инженер поддержки', family: 'review', path: 'M 495 82 C 515 40, 530 40, 546 82', lx: 523, ly: 22 },
    { id: 'e-close', from: 'review', to: 'closed', kind: 'auto', label: 'Закрыть / 5 дн.', roles: 'Клиент или таймер', family: 'closed', path: 'M 657 114 C 657 176, 657 204, 657 262', lx: 657, ly: 188 },
  ];

  const ROLE_PERSONAS = {
    home:     { initials: 'ГА', short: 'Гусева А. И.',   full: 'Гусева Анна Игоревна · клиент' },
    article:  { initials: 'ГА', short: 'Гусева А. И.',   full: 'Гусева Анна Игоревна · клиент' },
    helpdesk: { initials: 'ЛМ', short: 'Лебедева М. О.', full: 'Лебедева Мария Олеговна · инженер' },
    routes:   { initials: 'ВА', short: 'Воронцов А. С.', full: 'Воронцов Александр Сергеевич · администратор' },
  };

  /* ===== НАВИГАЦИЯ И ПЕРЕКЛЮЧЕНИЕ ДИЗАЙНА ===== */
  function setDesign(design) {
    if (!DESIGN_NAMES[design]) return;
    STATE.design = design;
    html.dataset.design = design;
    if (design === 'vitrina') setAssistantOpen(false, false);
    const badge = document.getElementById('dock-current-badge');
    if (badge) badge.textContent = DESIGN_NAMES[design];
    document.querySelectorAll('[data-set-design]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setDesign === design));
    });
    if (STATE.screen === 'routes') requestAnimationFrame(fitRouteViewport);
  }

  function setTheme(theme) {
    STATE.theme = theme === 'dark' ? 'dark' : 'light';
    html.dataset.theme = STATE.theme;
    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setTheme === STATE.theme));
    });
    document.querySelectorAll('[data-theme-toggle] .ms-i').forEach((ic) => {
      ic.className = STATE.theme === 'dark' ? 'ms-i ms-i--sun' : 'ms-i ms-i--moon';
    });
  }

  function updateChrome() {
    const sc = STATE.screen;
    app.dataset.screen = sc;
    document.querySelectorAll('.app-screen').forEach((el) => {
      el.hidden = el.dataset.screen !== sc;
    });
    document.querySelectorAll('[data-nav]').forEach((el) => {
      if (el.dataset.nav === sc) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-set-screen]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setScreen === sc));
    });

    ctxKb.hidden = sc !== 'article';
    ctxAdmin.hidden = sc !== 'routes';
    if (sc === 'article' || sc === 'routes') {
      if (app.dataset.column === 'none') delete app.dataset.column;
      // В узких 3-колоночных фреймах (<= 1180px) для доски маршрутов сворачиваем левую колонку, чтобы схема читалась крупно
      if (sc === 'routes' && window.innerWidth <= 1180) app.dataset.column = 'closed';
    } else {
      app.dataset.column = 'none';
    }

    // Синхронизируем роль пользователя в интерфейсе (клиент / инженер / администратор)
    const p = ROLE_PERSONAS[sc] || ROLE_PERSONAS.home;
    const ra = document.getElementById('rail-avatar');
    const rn = document.getElementById('rail-user-name');
    const rb = document.getElementById('rail-profile-btn');
    const va = document.getElementById('vt-avatar');
    const vn = document.getElementById('vt-user-name');
    if (ra) ra.textContent = p.initials;
    if (rn) rn.textContent = p.full;
    if (rb) rb.dataset.tip = p.full;
    if (va) va.textContent = p.initials;
    if (vn) vn.textContent = p.short;

    // Крошки и кнопки полосы страницы
    if (sc === 'home') {
      barCrumbs.innerHTML = '<span aria-current="page">Главная</span>';
      barTools.innerHTML = '<button class="us-ib" type="button" data-tip="Поиск  ·  Ctrl K" data-tip-pos="below-end" aria-label="Поиск"><i class="ms-i ms-i--search"></i></button>';
    } else if (sc === 'article') {
      barCrumbs.innerHTML = '<a href="#article">База знаний</a><span class="us-sep">/</span><a href="#article">Установка</a><span class="us-sep">/</span><a href="#article">Обновление 1.0</a><span class="us-sep">/</span><span aria-current="page">Установка обновления 1.0 на сервер</span>';
      barTools.innerHTML = '<button class="us-ib" type="button" aria-label="Сохранить"><i class="ms-i ms-i--bookmark"></i></button><button class="us-ib" type="button" aria-label="Скопировать ссылку"><i class="ms-i ms-i--link"></i></button><button class="us-ib" type="button" aria-label="На весь экран"><i class="ms-i ms-i--maximize-2"></i></button>';
    } else if (sc === 'helpdesk') {
      barCrumbs.innerHTML = STATE.hdView === 'detail'
        ? '<a href="#helpdesk" id="crumb-hd-back">Поддержка</a><span class="us-sep">/</span><span aria-current="page">№ 2184</span>'
        : '<span aria-current="page">Поддержка</span>';
      barTools.innerHTML = '<button class="us-ib" type="button" aria-label="Поиск"><i class="ms-i ms-i--search"></i></button>';
      const backCrumb = document.getElementById('crumb-hd-back');
      if (backCrumb) backCrumb.addEventListener('click', (e) => { e.preventDefault(); setHelpdeskView('queue'); });
    } else if (sc === 'routes') {
      barCrumbs.innerHTML = '<a href="#routes">Администрирование</a><span class="us-sep">/</span><span aria-current="page">Настройка Helpdesk</span>';
      barTools.innerHTML = '';
    }
    mainScroll.scrollTop = 0;
    updateArticleScrollSpy();
    if (sc === 'routes') requestAnimationFrame(fitRouteViewport);
  }

  function setScreen(screen) {
    if (!['home', 'article', 'helpdesk', 'routes'].includes(screen)) return;
    STATE.screen = screen;
    updateChrome();
  }

  /* ===== РЕАЛЬНЫЙ ВИДЖЕТ ИИ-ПОМОЩНИКА (кружок-маскот справа внизу + панель чата справа) ===== */
  const aiToggleBtn = document.getElementById('kb-assistant-toggle');
  const aiPane = document.getElementById('kb-assistant');
  const aiPaneClose = document.getElementById('kb-assistant-close');
  const aiPaneQ = document.getElementById('kb-assistant-q');
  const aiPaneAns = document.getElementById('kb-assistant-ans');
  const aiPaneInput = document.getElementById('kb-assistant-input');
  let aiOpen = false;
  let aiArrivalStop = null;

  const AI_ANSWERS = {
    'Как безопасно обновить сервер до версии 1.0?':
      'Остановите службы <code>maxsoft</code>, сделайте резервную копию каталога <code>/var/lib/maxsoft</code> и запустите установщик с флагом <code>--upgrade</code> [1]. После запуска проверьте версию командой <code>maxsoft --version</code> — должно быть <code>1.0.0</code>. Откат возможен только из резервной копии [2].',
    'Как перенести лицензию при замене ПК?':
      'На старом компьютере закройте программу и запустите мастер деактивации лицензии, затем введите серийный номер на новом рабочем месте [1]. Если старый ПК не включается, оформите обращение в поддержку с номером договора для сброса привязки [2].',
    'О чём статья про обновление 1.0?':
      'Статья описывает минимальные и рекомендуемые требования к серверу, команды резервного копирования перед установкой, видеоинструкцию мастера обновления и чек-лист проверки после запуска [1].',
  };

  function playBubbleReveal(panel, trigger) {
    if (aiArrivalStop) { aiArrivalStop(); aiArrivalStop = null; }
    if (html.dataset.embed === '1' || typeof panel.animate !== 'function' || !CSS?.supports?.('clip-path', 'circle(1px at 1px 1px)')) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    const rect = panel.getBoundingClientRect();
    const from = trigger?.getBoundingClientRect();
    if (!rect.width || !rect.height || !from?.width) return;
    const cx = (from.left + from.width / 2) - rect.left;
    const cy = (from.top + from.height / 2) - rect.top;
    const reach = Math.max(Math.hypot(cx, cy), Math.hypot(rect.width - cx, cy), Math.hypot(cx, rect.height - cy), Math.hypot(rect.width - cx, rect.height - cy)) + 6;
    const r0 = (from.width / 2) * 1.08;
    const anim = panel.animate(
      [
        { clipPath: `circle(${r0.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` },
        { clipPath: `circle(${reach.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` },
      ],
      { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    aiArrivalStop = () => anim.cancel();
  }

  function setAssistantOpen(open, animate = true, query) {
    if (STATE.design === 'vitrina' && open) {
      setHomeAiOpen(true, query);
      return;
    }
    aiOpen = Boolean(open);
    if (query) {
      aiPaneQ.textContent = query;
      aiPaneAns.innerHTML = AI_ANSWERS[query] || `По запросу «${query}» найдены инструкции в разделе «Установка и обновление». Проверьте резервную копию и параметры запуска службы <code>maxsoft</code> [1].`;
    }
    if (aiPane) {
      aiPane.hidden = !aiOpen;
      if (!aiOpen) aiPane.style.clipPath = '';
    }
    if (aiToggleBtn) aiToggleBtn.setAttribute('aria-expanded', String(aiOpen));
    if (aiOpen && animate && aiPane) playBubbleReveal(aiPane, aiToggleBtn);
  }

  aiToggleBtn?.addEventListener('click', () => setAssistantOpen(!aiOpen, true));
  aiPaneClose?.addEventListener('click', () => setAssistantOpen(false, false));
  document.querySelectorAll('[data-ai-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => setAssistantOpen(true, false, btn.dataset.aiPrompt));
  });
  document.getElementById('kb-assistant-send')?.addEventListener('click', () => {
    const q = (aiPaneInput?.value || '').trim();
    if (!q) return;
    setAssistantOpen(true, false, q);
    aiPaneInput.value = '';
  });
  document.getElementById('kb-assistant-clear')?.addEventListener('click', () => {
    if (aiPaneInput) { aiPaneInput.value = ''; aiPaneInput.focus(); }
  });

  /* ===== ЭКРАН 1: ГЛАВНАЯ — ПОИСК, ИИ И SPOTLIGHT ===== */
  const aiBtn = document.getElementById('home-ai-btn');
  const aiDrawer = document.getElementById('home-ai-drawer');
  const aiClose = document.getElementById('home-ai-close');
  const vtPill = document.getElementById('vt-mode-pill');
  const homeSearchInput = document.getElementById('home-search-input');

  function setHomeAiOpen(open, query) {
    aiDrawer.hidden = !open;
    if (query) {
      document.getElementById('home-ai-q').textContent = query;
      const ansEl = document.getElementById('home-ai-ans');
      if (ansEl) {
        ansEl.innerHTML = AI_ANSWERS[query] || `По запросу «${query}» найдены инструкции в разделе «Установка и обновление». Проверьте резервную копию и параметры запуска службы <code>maxsoft</code> [1].`;
      }
    }
    if (vtPill) {
      vtPill.dataset.mode = open ? 'ai' : 'search';
      vtPill.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.searchMode === (open ? 'ai' : 'search')));
      });
    }
    if (homeSearchInput) {
      homeSearchInput.placeholder = open
        ? 'Спросите ИИ-помощника своими словами…'
        : 'Поиск по базе знаний';
    }
  }
  homeSearchInput?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const val = (homeSearchInput.value || '').trim();
    if (STATE.design === 'vitrina' && vtPill?.dataset.mode === 'ai') {
      setHomeAiOpen(true, val || 'Как безопасно обновить сервер до версии 1.0?');
    } else {
      setScreen('article');
    }
  });
  aiBtn.addEventListener('click', () => {
    if (STATE.design === 'vitrina') setHomeAiOpen(aiDrawer.hidden);
    else setAssistantOpen(true, true);
  });
  aiClose.addEventListener('click', () => setHomeAiOpen(false));
  if (vtPill) {
    vtPill.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => setHomeAiOpen(b.dataset.searchMode === 'ai'));
    });
  }
  document.querySelectorAll('[data-example]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      homeSearchInput.value = a.dataset.example;
      if (vtPill && vtPill.dataset.mode === 'ai') {
        setHomeAiOpen(true, `Что важно знать про «${a.dataset.example}»?`);
      } else {
        setScreen('article');
      }
    });
  });
  document.getElementById('home-search-go').addEventListener('click', () => setScreen('article'));

  // Spotlight hover на плитках разделов (Витрина)
  document.querySelectorAll('.sec-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ===== ЭКРАН 2: СТАТЬЯ — СКРОЛЛ, ВИДЕО, ЛАЙТБОКС, ОГЛАВЛЕНИЕ ===== */
  const videoEl = document.getElementById('article-video');
  const videoPlayBtn = document.getElementById('video-play-btn');
  const videoTrack = document.getElementById('video-track');
  const videoTime = document.getElementById('video-time');
  const videoHudPct = document.getElementById('video-hud-pct');
  const videoHudStep = document.getElementById('video-hud-step');
  let videoRaf = null;

  function setVideoProgress(pct, playing) {
    STATE.videoPct = Math.max(0, Math.min(100, pct));
    if (typeof playing === 'boolean') STATE.videoPlaying = playing;
    videoEl.classList.toggle('is-playing', STATE.videoPlaying);
    videoTrack.style.setProperty('--vp', `${STATE.videoPct.toFixed(1)}%`);
    const sec = Math.round((STATE.videoPct / 100) * 188);
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    videoTime.textContent = `${m}:${s} / 3:08`;
    videoPlayBtn.innerHTML = `<i class="ms-i ms-i--${STATE.videoPlaying ? 'pause' : 'play'} ms-i--sm"></i>`;
    videoHudPct.textContent = `${m}:${s}`;
    videoHudStep.textContent = STATE.videoPct < 45
      ? 'Этап 2/4 · Проверка резервной копии и миграция БД'
      : STATE.videoPct < 78
        ? 'Этап 3/4 · Перезапуск служб и прогрев индекса базы знаний'
        : 'Этап 4/4 · Проверка версии maxsoft 1.0.0 завершена';
  }
  function toggleVideo() {
    setVideoProgress(STATE.videoPct, !STATE.videoPlaying);
    if (videoRaf) cancelAnimationFrame(videoRaf);
    if (STATE.videoPlaying) {
      let last = performance.now();
      const step = (now) => {
        if (!STATE.videoPlaying) return;
        const dt = (now - last) / 1000;
        last = now;
        const next = STATE.videoPct + dt * 6;
        setVideoProgress(next >= 100 ? 10 : next, true);
        videoRaf = requestAnimationFrame(step);
      };
      videoRaf = requestAnimationFrame(step);
    }
  }
  document.getElementById('video-screen').addEventListener('click', toggleVideo);
  videoPlayBtn.addEventListener('click', toggleVideo);
  videoTrack.addEventListener('click', (e) => {
    const r = videoTrack.getBoundingClientRect();
    setVideoProgress(((e.clientX - r.left) / r.width) * 100);
  });

  // Лайтбокс фото
  const lightbox = document.getElementById('img-lightbox');
  function setLightbox(open) { lightbox.hidden = !open; }
  document.getElementById('article-figure').addEventListener('click', () => setLightbox(true));
  document.getElementById('lightbox-close').addEventListener('click', () => setLightbox(false));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) setLightbox(false); });

  // «Статья помогла?»
  document.querySelectorAll('[data-helpful]').forEach((b) => {
    b.addEventListener('click', () => {
      document.getElementById('helpful-note').textContent = b.dataset.helpful === 'yes'
        ? 'Спасибо! Отметка передана команде Макссофт.'
        : 'Спасибо за сигнал — проверим и дополним инструкцию.';
    });
  });

  // Scroll-spy оглавления и прогресс чтения
  function updateArticleScrollSpy() {
    if (STATE.screen !== 'article') return;
    const max = Math.max(1, mainScroll.scrollHeight - mainScroll.clientHeight);
    const pct = Math.max(6, Math.min(100, (mainScroll.scrollTop / max) * 100));
    const bar = document.getElementById('read-progress');
    if (bar) bar.style.setProperty('--read-pct', `${pct.toFixed(1)}%`);

    const ids = ['sec-req', 'sec-prep', 'sec-inst', 'sec-chk', 'sec-files'];
    let active = ids[0];
    const baseTop = mainScroll.getBoundingClientRect().top;
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top - baseTop <= 140) active = id;
    }
    document.querySelectorAll('#article-toc a').forEach((a) => {
      if (a.dataset.tocTarget === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  mainScroll.addEventListener('scroll', updateArticleScrollSpy, { passive: true });
  document.querySelectorAll('#article-toc a').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(a.dataset.tocTarget);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ===== ЭКРАН 3: HELPDESK — ТАБЛИЦА, КАНБАН И КАРТОЧКА ===== */
  const hdTbody = document.getElementById('hd-tbody');
  const hdKanban = document.getElementById('hd-kanban-pane');
  const hdTablePane = document.getElementById('hd-table-pane');
  const hdQueueView = document.getElementById('hd-queue-view');
  const hdDetailView = document.getElementById('hd-detail-view');
  const hdSearch = document.getElementById('hd-search');

  function filteredTickets() {
    const q = (hdSearch.value || '').trim().toLowerCase();
    return TICKETS.filter((t) => {
      if (STATE.hdTab !== 'all' && !t.tab.includes(STATE.hdTab)) return false;
      if (!q) return true;
      return String(t.id).includes(q) || t.subject.toLowerCase().includes(q) || t.company.toLowerCase().includes(q);
    });
  }

  function renderHelpdesk() {
    const rows = filteredTickets();
    hdTbody.innerHTML = rows.map((t) => {
      const m = STAGE_META[t.stage];
      return `<tr>
        <td class="us-mono">${t.id}</td>
        <td><a class="us-rowlink" href="#helpdesk" data-open-ticket="${t.id}">${t.subject}</a></td>
        <td><div class="us-cut">${t.company}</div></td>
        <td><span class="ms-status ${m.cls}"><i class="ms-i ms-i--${m.icon} ms-i--sm"></i>${t.status}</span></td>
        <td>${t.assignee === 'Не назначен' ? '<span class="ms-muted">Не назначен</span>' : t.assignee}</td>
        <td class="ms-muted">${t.updated}</td>
      </tr>`;
    }).join('');

    const stages = [
      { key: 'new', title: 'Новое', icon: 'inbox' },
      { key: 'working', title: 'В работе', icon: 'play' },
      { key: 'waiting', title: 'Ждём ответа', icon: 'hourglass' },
      { key: 'review', title: 'Проверка решения', icon: 'list-checks' },
      { key: 'closed', title: 'Закрыто', icon: 'check' },
    ];
    hdKanban.innerHTML = stages.map((st) => {
      const items = rows.filter((t) => t.stage === st.key);
      if (items.length === 0 && STATE.hdTab !== 'all') return '';
      return `<section class="queue-kanban__column" data-kind="${st.key}">
        <header class="queue-kanban__head">
          <i class="ms-i ms-i--${st.icon} ms-i--sm"></i>
          <h3>${st.title}</h3>
          <span class="queue-kanban__count">${items.length}</span>
        </header>
        <ul class="queue-kanban__cards">
          ${items.map((t) => `<li>
            <a class="queue-kanban__card" href="#helpdesk" data-open-ticket="${t.id}">
              <span class="queue-kanban__num">№ ${t.id}</span>
              <span class="queue-kanban__subj">${t.subject}</span>
              <div class="queue-kanban__meta"><span class="queue-kanban__co">${t.company}</span><span class="queue-kanban__dt">${t.updated}</span></div>
            </a>
          </li>`).join('')}
        </ul>
      </section>`;
    }).join('');

    hdQueueView.querySelectorAll('[data-open-ticket]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        openTicketById(Number(a.dataset.openTicket) || 2184);
      });
    });
  }

  function openTicketById(id) {
    const t = TICKETS.find((x) => x.id === id) || TICKETS[0];
    document.getElementById('td-title').textContent = t.subject;
    document.getElementById('td-meta').textContent = `№ ${t.id} · ${t.updated} · ${t.company}`;
    setTicketStatus(t.stage);
    setHelpdeskView('detail');
    if (STATE.screen !== 'helpdesk') setScreen('helpdesk');
  }

  function setHelpdeskMode(mode) {
    STATE.hdMode = mode === 'kanban' ? 'kanban' : 'table';
    hdTablePane.hidden = STATE.hdMode !== 'table';
    hdKanban.hidden = STATE.hdMode !== 'kanban';
    const gb = document.getElementById('hd-groupby');
    if (gb) gb.hidden = STATE.hdMode !== 'kanban';
    document.querySelectorAll('#hd-view-switch button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.hdMode === STATE.hdMode));
    });
  }

  function setHelpdeskView(view) {
    STATE.hdView = view === 'detail' ? 'detail' : 'queue';
    hdQueueView.hidden = STATE.hdView !== 'queue';
    hdDetailView.hidden = STATE.hdView !== 'detail';
    if (STATE.screen === 'helpdesk') updateChrome();
  }

  document.querySelectorAll('#hd-view-switch button').forEach((b) => {
    b.addEventListener('click', () => setHelpdeskMode(b.dataset.hdMode));
  });
  document.querySelectorAll('#hd-tabs .ms-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      STATE.hdTab = tab.dataset.tab;
      document.querySelectorAll('#hd-tabs .ms-tab').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      renderHelpdesk();
    });
  });
  hdSearch.addEventListener('input', renderHelpdesk);
  document.getElementById('hd-back-btn').addEventListener('click', () => setHelpdeskView('queue'));

  // Статус обращения чипом (v3.8)
  const stTrigger = document.getElementById('td-status-trigger');
  const stMenu = document.getElementById('td-status-menu');
  function setTicketStatus(stage) {
    const m = STAGE_META[stage] || STAGE_META.working;
    STATE.ticketStatus = stage;
    stTrigger.className = `ticket-status-trigger ${m.cls}`;
    document.getElementById('td-status-icon').className = `ms-i ms-i--${m.icon} ms-i--sm`;
    document.getElementById('td-status-label').textContent = m.label;
    stMenu.hidden = true;
    stTrigger.setAttribute('aria-expanded', 'false');

    const stepNum = m.step;
    document.querySelectorAll('#td-steps li').forEach((li, idx) => {
      const n = idx + 1;
      li.dataset.state = n < stepNum ? 'done' : n === stepNum ? 'current' : 'todo';
    });
  }
  stTrigger.addEventListener('click', () => {
    const open = stMenu.hidden;
    stMenu.hidden = !open;
    stTrigger.setAttribute('aria-expanded', String(open));
  });
  stMenu.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => setTicketStatus(b.dataset.setStatus));
  });
  document.getElementById('td-reply-send').addEventListener('click', () => {
    const inp = document.getElementById('td-reply-input');
    const txt = inp.value.trim();
    if (!txt) return;
    const li = document.createElement('li');
    li.className = 'us-msg';
    li.dataset.role = 'client';
    li.innerHTML = `<span class="ms-avatar">ГА</span><div><div class="us-msg__meta"><b>Гусева Анна Игоревна</b><span>ООО «Северный ветер»</span><span>только что</span></div><p></p></div>`;
    li.querySelector('p').textContent = txt;
    document.getElementById('td-thread').appendChild(li);
    inp.value = '';
  });

  /* ===== ЭКРАН 4: КОНСТРУКТОР МАРШРУТОВ (доска + инспектор + сценарий) ===== */
  const rbSvg = document.getElementById('rb-svg');
  const rbNodes = document.getElementById('rb-nodes');
  const rbLabels = document.getElementById('rb-labels');
  const rbViewport = document.getElementById('rb-viewport');
  const rbWork = document.getElementById('rb-work');
  const rbInspTitle = document.getElementById('rb-insp-title');
  const rbInspBody = document.getElementById('rb-insp-body');
  const famColorVar = {
    new: 'var(--status-new)',
    working: 'var(--status-working)',
    waiting: 'var(--status-waiting)',
    review: 'var(--status-review)',
    closed: 'var(--status-closed)',
  };

  function connectedSets(sel) {
    const nodes = new Set();
    const edges = new Set();
    if (!sel) return null;
    if (sel.kind === 'node') {
      nodes.add(sel.id);
      ROUTE_EDGES.forEach((e) => {
        if (e.from === sel.id || e.to === sel.id) {
          edges.add(e.id);
          nodes.add(e.from);
          nodes.add(e.to);
        }
      });
    } else {
      const e = ROUTE_EDGES.find((x) => x.id === sel.id);
      if (e) { edges.add(e.id); nodes.add(e.from); nodes.add(e.to); }
    }
    return { nodes, edges };
  }

  function renderRouteBoard() {
    const focus = connectedSets(STATE.routeSelected);
    const defs = Object.entries(famColorVar).map(([fam, col]) =>
      `<marker id="arr-${fam}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 1 1 L 9 5 L 1 9 z" fill="${col}"/></marker>`
    ).join('') + `<marker id="arr-fire" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 1 1 L 9 5 L 1 9 z" fill="var(--success)"/></marker>`;

    const edgeSvg = ROUTE_EDGES.map((e) => {
      const isFire = STATE.routeFireEdge === e.id;
      const isHot = STATE.routeSelected && ((STATE.routeSelected.kind === 'edge' && STATE.routeSelected.id === e.id) || (focus && focus.edges.has(e.id)));
      const isDim = focus && !focus.edges.has(e.id) && !isFire;
      return `<g class="rb-edge-group ${isDim ? 'is-dim' : ''} ${isHot ? 'is-hot' : ''} ${isFire ? 'is-fire' : ''}" style="--ec:${famColorVar[e.family]}">
        <path id="path-${e.id}" class="rb-edge-path ${e.kind === 'auto' ? 'rb-edge-path--auto' : ''}" d="${e.path}" marker-end="url(#arr-${isFire ? 'fire' : e.family})"/>
      </g>`;
    }).join('');

    rbSvg.innerHTML = `<defs>${defs}</defs>${edgeSvg}<circle id="rb-fire-halo" class="rb-token-halo" r="16" cx="-20" cy="-20"/><circle id="rb-fire-dot" class="rb-token" r="8.5" cx="-20" cy="-20"/>`;

    rbNodes.innerHTML = ROUTE_NODES.map((n) => {
      const sel = STATE.routeSelected?.kind === 'node' && STATE.routeSelected.id === n.id;
      const dim = focus && !focus.nodes.has(n.id);
      const cap = `${n.stage}${n.family === 'closed' ? '' : ` · ${n.count} обр.`}${n.start ? ' · старт' : ''}`;
      return `<div class="rb-node ${sel ? 'is-selected' : ''} ${dim ? 'is-dim' : ''}" data-node-id="${n.id}" data-family="${n.family}" style="left:${n.x}px;top:${n.y}px">
        <span class="rb-ico-wrap"><i class="ms-i ms-i--${n.icon}"></i></span>
        <span class="rb-node__text">
          <span class="rb-node__name">${n.name}</span>
          <span class="rb-node__cap">${cap}</span>
        </span>
      </div>`;
    }).join('');

    rbLabels.innerHTML = ROUTE_EDGES.map((e) => {
      const sel = STATE.routeSelected?.kind === 'edge' && STATE.routeSelected.id === e.id;
      const isFire = STATE.routeFireEdge === e.id;
      const dim = focus && !focus.edges.has(e.id) && !isFire;
      const ic = e.kind === 'auto' ? 'zap' : 'arrow-right';
      return `<button type="button" class="rb-elabel ${sel ? 'is-selected' : ''} ${dim ? 'is-dim' : ''} ${isFire ? 'is-fire' : ''}" data-edge-id="${e.id}" style="left:${e.lx}px;top:${e.ly}px;--ec:${famColorVar[e.family]}">
        <i class="ms-i ms-i--${ic} ms-i--sm" style="color:${isFire ? 'var(--success)' : famColorVar[e.family]}"></i>
        <span>${e.label}</span>
      </button>`;
    }).join('');

    rbNodes.querySelectorAll('[data-node-id]').forEach((el) => {
      el.addEventListener('click', () => selectRoute({ kind: 'node', id: el.dataset.nodeId }));
    });
    rbLabels.querySelectorAll('[data-edge-id]').forEach((el) => {
      el.addEventListener('click', () => selectRoute({ kind: 'edge', id: el.dataset.edgeId }));
    });
    renderRouteInspector();
  }

  function renderRouteInspector() {
    const sel = STATE.routeSelected;
    if (!sel) {
      rbInspTitle.textContent = 'Свойства маршрута';
      rbInspBody.innerHTML = '<p class="ms-muted">Выберите любой блок статуса или стрелку перехода на схеме, чтобы настроить названия, этап и роли.</p>';
      return;
    }
    if (sel.kind === 'node') {
      const n = ROUTE_NODES.find((x) => x.id === sel.id);
      if (!n) return;
      const outEdges = ROUTE_EDGES.filter((e) => e.from === n.id);
      rbInspTitle.textContent = `Статус · ${n.name}`;
      rbInspBody.innerHTML = `
        <div class="ms-field">
          <label for="insp-name">Название для сотрудников</label>
          <input class="ms-input" id="insp-name" value="${n.name}">
        </div>
        <div class="ms-field">
          <label for="insp-cname">Название для клиента</label>
          <input class="ms-input" id="insp-cname" value="${n.clientName}">
          <span class="ms-hint">Без внутренних терминов: его видит клиент.</span>
        </div>
        <div class="rb-sec">
          <h4>Этап маршрута</h4>
          <div class="ms-row"><span class="ms-status ms-status--${n.family}"><i class="ms-i ms-i--${n.icon} ms-i--sm"></i>${n.stage}</span><i class="ms-i ms-i--lock ms-i--sm" style="color:var(--muted)"></i></div>
        </div>
        <div class="rb-sec">
          <h4>Исходящие переходы (${outEdges.length})</h4>
          <ul class="rb-edge-links">
            ${outEdges.map((e) => {
              const target = ROUTE_NODES.find((x) => x.id === e.to);
              return `<li><button type="button" data-pick-edge="${e.id}"><i class="ms-i ms-i--${e.kind === 'auto' ? 'zap' : 'arrow-right'} ms-i--sm"></i><span>${target.name} <small>· ${e.label}</small></span></button></li>`;
            }).join('') || '<li class="ms-small ms-muted">Финальный статус маршрута</li>'}
          </ul>
        </div>`;
      const nameInp = document.getElementById('insp-name');
      nameInp.addEventListener('input', () => {
        n.name = nameInp.value || '(без названия)';
        document.getElementById('rb-save-note').textContent = 'Есть несохранённые правки…';
        const domName = rbNodes.querySelector(`[data-node-id="${n.id}"] .rb-node__name`);
        if (domName) domName.textContent = n.name;
        rbInspTitle.textContent = `Статус · ${n.name}`;
      });
      rbInspBody.querySelectorAll('[data-pick-edge]').forEach((b) => {
        b.addEventListener('click', () => selectRoute({ kind: 'edge', id: b.dataset.pickEdge }));
      });
    } else {
      const e = ROUTE_EDGES.find((x) => x.id === sel.id);
      if (!e) return;
      const fromN = ROUTE_NODES.find((x) => x.id === e.from);
      const toN = ROUTE_NODES.find((x) => x.id === e.to);
      rbInspTitle.textContent = `Переход · ${e.label}`;
      rbInspBody.innerHTML = `
        <div class="rb-sec">
          <h4>Направление</h4>
          <div class="ms-row"><b>${fromN.name}</b><i class="ms-i ms-i--arrow-right ms-i--sm"></i><b>${toN.name}</b></div>
        </div>
        <div class="ms-field">
          <label>Тип перехода</label>
          <input class="ms-input" value="${e.kind === 'auto' ? 'Автоматический (по событию / таймеру)' : 'Ручной (кнопка в обращении)'}" readonly>
        </div>
        <div class="ms-field">
          <label>Кто выполняет</label>
          <input class="ms-input" value="${e.roles}" readonly>
        </div>`;
    }
  }

  function selectRoute(sel) {
    STATE.routeSelected = sel;
    rbWork.dataset.inspector = 'open';
    renderRouteBoard();
  }

  function setRouteFire(edgeId, progress) {
    STATE.routeFireEdge = edgeId;
    renderRouteBoard();
    const dot = document.getElementById('rb-fire-dot');
    const halo = document.getElementById('rb-fire-halo');
    const pathEl = edgeId ? document.getElementById(`path-${edgeId}`) : null;
    if (dot && pathEl && typeof progress === 'number') {
      const p = Math.max(0, Math.min(1, progress));
      const len = pathEl.getTotalLength();
      const pt = pathEl.getPointAtLength(p * len);
      dot.setAttribute('cx', pt.x.toFixed(1));
      dot.setAttribute('cy', pt.y.toFixed(1));
      dot.classList.add('is-active');
      if (halo) {
        halo.setAttribute('cx', pt.x.toFixed(1));
        halo.setAttribute('cy', pt.y.toFixed(1));
        halo.classList.add('is-active');
      }
      if (p >= 0.82) {
        const edge = ROUTE_EDGES.find((x) => x.id === edgeId);
        if (edge) {
          const targetEl = rbNodes.querySelector(`[data-node-id="${edge.to}"]`);
          if (targetEl) targetEl.classList.add('is-target');
        }
      }
    }
  }

  let fireRaf = null;
  function runScenarioDemo() {
    const ev = document.getElementById('sim-event').value;
    const map = {
      ask_client: { edge: 'e-ask', text: 'Сработает ручной переход «Запросить уточнение» → статус «Ждём ответа клиента».' },
      client_reply: { edge: 'e-reply', text: 'Сработает автопереход «Ответ клиента» → обращение вернётся в статус «В работе».' },
      to_review: { edge: 'e-rev', text: 'Сработает переход «Отправить решение» → клиент получит запрос на подтверждение.' },
    };
    const pick = map[ev] || map.ask_client;
    const box = document.getElementById('sim-result');
    document.getElementById('sim-result-text').textContent = pick.text;
    box.hidden = false;
    if (fireRaf) cancelAnimationFrame(fireRaf);
    const t0 = performance.now();
    const anim = (now) => {
      const p = ((now - t0) % 1400) / 1400;
      setRouteFire(pick.edge, p);
      if (now - t0 < 2800) fireRaf = requestAnimationFrame(anim);
      else setRouteFire(pick.edge, 0.92);
    };
    fireRaf = requestAnimationFrame(anim);
  }
  document.getElementById('sim-run-btn').addEventListener('click', runScenarioDemo);
  document.getElementById('rb-check-btn').addEventListener('click', () => {
    document.getElementById('rb-save-note').textContent = 'Проблем не найдено: маршрут готов к применению';
  });
  document.getElementById('rb-apply-btn').addEventListener('click', () => {
    document.getElementById('rb-save-note').textContent = 'Маршрут применён (v4)';
  });
  function fitRouteViewport() {
    if (STATE.screen === 'routes') {
      if (window.innerWidth <= 1180) app.dataset.column = 'closed';
      else if (app.dataset.column === 'closed') delete app.dataset.column;
    }
    const stage = document.getElementById('rb-stage');
    if (!stage || !stage.clientWidth) return;
    const scaleX = (stage.clientWidth - 16) / 776;
    const scaleY = (stage.clientHeight - 8) / 356;
    const baseScale = Math.min(1.02, Math.max(0.55, Math.min(scaleX, scaleY)));
    const finalScale = +(baseScale * STATE.routeZoom).toFixed(3);
    const tx = Math.max(0, (stage.clientWidth - 776 * finalScale) / 2);
    const ty = Math.max(0, (stage.clientHeight - 356 * finalScale) / 2);
    rbViewport.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${finalScale})`;
  }
  const rbStageEl = document.getElementById('rb-stage');
  if (rbStageEl && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => { if (STATE.screen === 'routes') fitRouteViewport(); }).observe(rbStageEl);
  }

  document.getElementById('rb-inspector-toggle').addEventListener('click', () => {
    rbWork.dataset.inspector = rbWork.dataset.inspector === 'open' ? 'closed' : 'open';
    requestAnimationFrame(fitRouteViewport);
  });
  document.getElementById('rb-insp-close').addEventListener('click', () => {
    rbWork.dataset.inspector = 'closed';
    requestAnimationFrame(fitRouteViewport);
  });
  document.getElementById('rb-zoom-in').addEventListener('click', () => {
    STATE.routeZoom = Math.min(1.25, +(STATE.routeZoom + 0.1).toFixed(2));
    fitRouteViewport();
    document.getElementById('rb-zoom-val').textContent = `${Math.round(STATE.routeZoom * 100)}%`;
  });
  document.getElementById('rb-zoom-out').addEventListener('click', () => {
    STATE.routeZoom = Math.max(0.75, +(STATE.routeZoom - 0.1).toFixed(2));
    fitRouteViewport();
    document.getElementById('rb-zoom-val').textContent = `${Math.round(STATE.routeZoom * 100)}%`;
  });
  window.addEventListener('resize', () => { if (STATE.screen === 'routes') fitRouteViewport(); });

  // Мобильный режим (как в эталоне Контура v3.3: < 760px) и ящик навигации
  const mobDrawer = document.getElementById('mobile-nav-drawer');
  function syncMobileMode() {
    if (window.innerWidth < 760) app.dataset.mobile = '';
    else delete app.dataset.mobile;
  }
  syncMobileMode();
  window.addEventListener('resize', syncMobileMode);

  function setMobDrawer(open) {
    if (mobDrawer) mobDrawer.hidden = !open;
  }
  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => setMobDrawer(true));
  document.getElementById('vt-mobile-menu-btn')?.addEventListener('click', () => setMobDrawer(true));
  document.getElementById('mobile-menu-close')?.addEventListener('click', () => setMobDrawer(false));
  mobDrawer?.addEventListener('click', (e) => { if (e.target === mobDrawer) setMobDrawer(false); });

  /* ===== РЕЙКА, ПАНЕЛЬ НАСТРОЕК ПОКАЗА И РЕЖИМ «3 СРАЗУ» ===== */
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (a.dataset.nav === 'helpdesk') STATE.hdView = 'queue';
      setScreen(a.dataset.nav);
      setMobDrawer(false);
    });
  });
  document.querySelectorAll('#screen-home [data-open-ticket]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openTicketById(Number(a.dataset.openTicket) || 2184);
    });
  });
  document.getElementById('rail-toggle').addEventListener('click', () => {
    const wide = app.dataset.rail === 'wide';
    if (wide) delete app.dataset.rail;
    else app.dataset.rail = 'wide';
  });
  document.getElementById('ctx-toggle').addEventListener('click', () => {
    if (app.dataset.column === 'closed') delete app.dataset.column;
    else app.dataset.column = 'closed';
  });
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    b.addEventListener('click', () => setTheme(STATE.theme === 'dark' ? 'light' : 'dark'));
  });

  // Плавающая кнопка «Настройки показа»
  const dockFab = document.getElementById('dock-fab');
  const dockPanel = document.getElementById('demo-panel');
  dockFab.addEventListener('click', () => {
    const open = dockPanel.hidden;
    dockPanel.hidden = !open;
    dockFab.setAttribute('aria-expanded', String(open));
  });
  document.getElementById('dock-close').addEventListener('click', () => {
    dockPanel.hidden = true;
    dockFab.setAttribute('aria-expanded', 'false');
  });
  document.querySelectorAll('[data-set-design]').forEach((b) => {
    b.addEventListener('click', () => setDesign(b.dataset.setDesign));
  });
  document.querySelectorAll('[data-set-screen]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.setScreen === 'helpdesk') STATE.hdView = 'queue';
      setScreen(b.dataset.setScreen);
    });
  });
  document.querySelectorAll('[data-set-theme]').forEach((b) => {
    b.addEventListener('click', () => setTheme(b.dataset.setTheme));
  });

  // Режим живого сравнения всех 3 вариантов на одном экране
  const cmpModal = document.getElementById('compare-modal');
  const cmpGrid = document.getElementById('compare-grid');
  let cmpScreen = 'home';

  function layoutCompareFrames() {
    cmpGrid.querySelectorAll('.compare-modal__framewrap').forEach((wrap) => {
      const iframe = wrap.querySelector('iframe');
      if (!iframe) return;
      const sx = wrap.clientWidth / 1440;
      const sy = wrap.clientHeight / 900;
      const s = Math.min(sx, sy);
      iframe.style.transform = `scale(${s})`;
      iframe.style.left = `${Math.max(0, (wrap.clientWidth - 1440 * s) / 2)}px`;
    });
  }
  function openCompare(sc) {
    cmpScreen = sc || STATE.screen;
    cmpModal.hidden = false;
    dockPanel.hidden = true;
    document.querySelectorAll('[data-cmp-screen]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.cmpScreen === cmpScreen));
    });
    const list = [
      { id: 'contour', title: '01 · Контур · текущий' },
      { id: 'gran', title: '02 · Грань · плотный + анимации' },
      { id: 'sreda', title: '03 · Среда · мягкий' },
      { id: 'vitrina', title: '04 · Витрина · портальный' },
    ];
    cmpGrid.innerHTML = list.map((d) => `
      <div class="compare-modal__cell">
        <div class="compare-modal__label"><span>${d.title}</span><button class="demo-dock__chip" style="height:22px;font-size:11px" data-pick-from-cmp="${d.id}">Открыть на весь экран</button></div>
        <div class="compare-modal__framewrap"><iframe src="./index.html?embed=1&design=${d.id}&screen=${cmpScreen}&theme=${STATE.theme}" title="${d.title}"></iframe></div>
      </div>`).join('');
    cmpGrid.querySelectorAll('[data-pick-from-cmp]').forEach((b) => {
      b.addEventListener('click', () => {
        cmpModal.hidden = true;
        setDesign(b.dataset.pickFromCmp);
        setScreen(cmpScreen);
      });
    });
    requestAnimationFrame(layoutCompareFrames);
  }
  document.getElementById('dock-compare').addEventListener('click', () => openCompare(STATE.screen));
  document.getElementById('compare-close').addEventListener('click', () => { cmpModal.hidden = true; });
  document.querySelectorAll('[data-cmp-screen]').forEach((b) => {
    b.addEventListener('click', () => openCompare(b.dataset.cmpScreen));
  });
  window.addEventListener('resize', () => { if (!cmpModal.hidden) layoutCompareFrames(); });

  // Горячие клавиши (1/2/3/4 для стилей, Ctrl+/ для ИИ-помощника, Esc для закрытия)
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '/' || e.code === 'Slash')) {
      if (STATE.design !== 'vitrina') {
        e.preventDefault();
        setAssistantOpen(!aiOpen, true);
      }
      return;
    }
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === '1') setDesign('contour');
    else if (e.key === '2') setDesign('gran');
    else if (e.key === '3') setDesign('sreda');
    else if (e.key === '4') setDesign('vitrina');
    else if (e.key === 'Escape') {
      setLightbox(false);
      setMobDrawer(false);
      setAssistantOpen(false, false);
      cmpModal.hidden = true;
      dockPanel.hidden = true;
    }
  });

  /* ===== ИНИЦИАЛИЗАЦИЯ ИЗ URL-ПАРАМЕТРОВ ===== */
  const q = new URLSearchParams(location.search);
  if (q.get('embed') === '1') html.dataset.embed = '1';
  renderHelpdesk();
  renderRouteBoard();
  setTheme(q.get('theme') || 'light');
  setDesign(q.get('design') || 'contour');
  setHelpdeskMode(q.get('hdMode') || 'table');
  if (q.get('hdView') === 'detail') STATE.hdView = 'detail';
  setScreen(q.get('screen') || 'home');
  if (STATE.hdView === 'detail') setHelpdeskView('detail');

  /* ===== ДЕТЕРМИНИРОВАННЫЙ API ДЛЯ 60FPS ВИДЕО ===== */
  window.MAXSOFT_DEMO = {
    setDesign,
    setTheme,
    setScreen,
    setHomeSearch(val) { homeSearchInput.value = val; },
    setHomeAiOpen,
    scrollMain(px) { mainScroll.scrollTop = px; updateArticleScrollSpy(); },
    setVideoProgress,
    setLightbox,
    setHelpdeskMode,
    setHelpdeskView,
    setHelpdeskTab(tab) {
      STATE.hdTab = tab;
      document.querySelectorAll('#hd-tabs .ms-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
      renderHelpdesk();
    },
    scrollToArticleEl(id, offset = 24) {
      const el = document.getElementById(id);
      if (!el) return 0;
      const top = Math.max(0, mainScroll.scrollTop + (el.getBoundingClientRect().top - mainScroll.getBoundingClientRect().top) - offset);
      mainScroll.scrollTop = top;
      updateArticleScrollSpy();
      return top;
    },
    getArticleElTop(id, offset = 24) {
      const el = document.getElementById(id);
      if (!el) return 0;
      return Math.max(0, mainScroll.scrollTop + (el.getBoundingClientRect().top - mainScroll.getBoundingClientRect().top) - offset);
    },
    setTicketStatus,
    setStatusMenuOpen(open) { stMenu.hidden = !open; stTrigger.setAttribute('aria-expanded', String(open)); },
    selectRoute,
    setRouteFire,
    fitRouteViewport,
    setScenarioResult(text) {
      const box = document.getElementById('sim-result');
      if (!text) { box.hidden = true; return; }
      document.getElementById('sim-result-text').textContent = text;
      box.hidden = false;
    },
    setCardHover(idx, mx, my) {
      document.querySelectorAll('.sec-card').forEach((c, i) => {
        const active = i === idx;
        c.classList.toggle('is-hover', active);
        if (active && typeof mx === 'number') {
          c.style.setProperty('--mx', `${mx}px`);
          c.style.setProperty('--my', `${my}px`);
        }
      });
    },
    resetTransientUI() {
      if (lightbox) {
        lightbox.hidden = true;
        lightbox.style.opacity = '';
        const card = lightbox.querySelector('.img-lightbox__card');
        if (card) card.style.transform = '';
      }
      if (stMenu) {
        stMenu.hidden = true;
        stMenu.style.opacity = '';
        stMenu.style.transform = '';
        stTrigger?.setAttribute('aria-expanded', 'false');
      }
      if (mobDrawer) mobDrawer.hidden = true;
      if (aiDrawer) {
        aiDrawer.hidden = true;
        aiDrawer.style.opacity = '';
        aiDrawer.style.transform = '';
        aiDrawer.style.maxHeight = '';
        aiDrawer.style.marginTop = '';
        aiDrawer.style.paddingTop = '';
        aiDrawer.style.paddingBottom = '';
        aiDrawer.style.overflow = '';
        aiDrawer.style.borderWidth = '';
      }
      if (aiPane) {
        aiPane.hidden = true;
        aiPane.style.clipPath = '';
        aiPane.style.opacity = '';
      }
      aiOpen = false;
      if (aiToggleBtn) {
        aiToggleBtn.setAttribute('aria-expanded', 'false');
        aiToggleBtn.classList.remove('is-hover');
        aiToggleBtn.style.opacity = '';
        const art = aiToggleBtn.querySelector('.kb-assistant-toggle-art');
        const tip = aiToggleBtn.querySelector('.kb-assistant-toggle-tip');
        const m1 = aiToggleBtn.querySelector('.rgp2-m1');
        const m2 = aiToggleBtn.querySelector('.rgp2-m2');
        if (art) { art.style.transform = ''; art.style.boxShadow = ''; }
        if (tip) { tip.style.opacity = ''; tip.style.visibility = ''; tip.style.transform = ''; }
        if (m1) m1.style.opacity = '';
        if (m2) m2.style.opacity = '';
        aiToggleBtn.querySelectorAll('.rgp2-iris, .rgp2-gt').forEach((el) => { el.style.transform = ''; });
      }
      if (vtPill) {
        vtPill.dataset.mode = 'search';
        vtPill.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.searchMode === 'search')));
        const th = vtPill.querySelector('.vt-mode-pill__thumb');
        if (th) { th.style.transform = ''; th.style.background = ''; }
      }
      document.querySelectorAll('.sec-card').forEach((c) => {
        c.classList.remove('is-hover');
        c.style.transform = '';
        c.style.boxShadow = '';
        c.style.borderColor = '';
        c.style.removeProperty('--spot-op');
        const ic = c.querySelector('.sec-card__ico');
        if (ic) ic.style.transform = '';
      });
      document.querySelectorAll('#screen-home .us-row').forEach((el) => {
        el.classList.remove('is-hover');
        el.style.transform = '';
        el.style.background = '';
      });
      document.querySelectorAll('#hd-kanban-pane .queue-kanban__card').forEach((el) => {
        el.classList.remove('is-hover');
        el.style.transform = '';
        el.style.boxShadow = '';
        el.style.borderColor = '';
      });
      document.querySelectorAll('.rb-node').forEach((el) => {
        el.classList.remove('is-hover');
        el.style.transform = '';
        el.style.boxShadow = '';
      });
      const simBox = document.getElementById('sim-result');
      if (simBox) { simBox.hidden = true; simBox.style.opacity = ''; simBox.style.transform = ''; }
      STATE.routeFireEdge = null;
    },
    setCardHoverSmooth(idx, p01, mx, my) {
      const p = Math.max(0, Math.min(1, p01 || 0));
      const d = STATE.design;
      document.querySelectorAll('.sec-card').forEach((c, i) => {
        const active = i === idx && p > 0.005;
        const ic = c.querySelector('.sec-card__ico');
        if (!active || d === 'contour') {
          c.classList.remove('is-hover');
          c.style.transform = '';
          c.style.boxShadow = '';
          c.style.borderColor = '';
          c.style.removeProperty('--spot-op');
          if (ic) ic.style.transform = '';
          return;
        }
        // Выразительная градация движения: Грань 3.5px -> Среда 5.5px -> Витрина 7px + 1.02x + плавный spotlight
        const lift = d === 'vitrina' ? 7.0 : d === 'sreda' ? 5.5 : 3.5;
        const sc = d === 'vitrina' ? 1 + 0.02 * p : d === 'sreda' ? 1 + 0.008 * p : 1;
        c.style.transform = `translateY(${(-lift * p).toFixed(2)}px) scale(${sc.toFixed(4)})`;
        c.style.borderColor = `color-mix(in srgb, var(--brand) ${Math.round((d === 'gran' ? 58 : 50) * p)}%, var(--line))`;
        const shA = (d === 'vitrina' ? 0.22 : d === 'sreda' ? 0.16 : 0.12) * p;
        const shBlur = d === 'vitrina' ? 28 : d === 'sreda' ? 22 : 14;
        c.style.boxShadow = `0 ${(4 + lift * 1.8 * p).toFixed(1)}px ${(8 + shBlur * p).toFixed(1)}px rgba(13, 42, 82, ${shA.toFixed(3)})`;
        if (ic) ic.style.transform = `scale(${(1 + (d === 'vitrina' ? 0.11 : 0.08) * p).toFixed(3)})`;
        if (d === 'vitrina') {
          c.style.setProperty('--spot-op', p.toFixed(3));
          if (typeof mx === 'number') {
            c.style.setProperty('--mx', `${mx.toFixed(1)}px`);
            c.style.setProperty('--my', `${my.toFixed(1)}px`);
          }
        }
      });
    },
    setRowHoverSmooth(idx, p01) {
      const p = Math.max(0, Math.min(1, p01 || 0));
      const d = STATE.design;
      document.querySelectorAll('#screen-home .us-row').forEach((el, i) => {
        if (i !== idx || p <= 0.005) {
          el.classList.remove('is-hover');
          el.style.transform = '';
          el.style.background = '';
          return;
        }
        const dx = d === 'contour' ? 0 : d === 'vitrina' ? 5 * p : 3.5 * p;
        el.style.transform = dx ? `translateX(${dx.toFixed(2)}px)` : '';
        el.style.background = `color-mix(in srgb, var(--side-hover) ${Math.round(100 * p)}%, transparent)`;
      });
    },
    setKanbanHoverByTicketSmooth(ticketId, p01) {
      const p = Math.max(0, Math.min(1, p01 || 0));
      const d = STATE.design;
      document.querySelectorAll('#hd-kanban-pane .queue-kanban__card').forEach((el) => {
        const match = String(el.dataset.openTicket) === String(ticketId);
        if (!match || p <= 0.005) {
          el.classList.remove('is-hover');
          el.style.transform = '';
          el.style.boxShadow = '';
          el.style.borderColor = '';
          return;
        }
        const lift = d === 'contour' ? 0 : d === 'vitrina' ? 6.5 * p : d === 'sreda' ? 5.0 * p : 3.5 * p;
        const sc = d === 'vitrina' ? 1 + 0.02 * p : 1;
        el.style.transform = lift ? `translateY(${(-lift).toFixed(2)}px) scale(${sc.toFixed(4)})` : '';
        el.style.borderColor = `color-mix(in srgb, var(--brand) ${Math.round(68 * p)}%, var(--line))`;
        if (d !== 'contour') {
          el.style.boxShadow = `0 ${(4 + 12 * p).toFixed(1)}px ${(12 + 18 * p).toFixed(1)}px rgba(13, 42, 82, ${(0.18 * p).toFixed(3)})`;
        }
      });
    },
    setRouteHoverSmooth(nodeId, p01) {
      const p = Math.max(0, Math.min(1, p01 || 0));
      const d = STATE.design;
      document.querySelectorAll('.rb-node').forEach((el) => {
        if (el.dataset.nodeId !== nodeId || p <= 0.005) {
          el.classList.remove('is-hover');
          el.style.transform = '';
          return;
        }
        const lift = d === 'contour' ? 0 : d === 'vitrina' ? 5.5 * p : d === 'sreda' ? 4.5 * p : 3.2 * p;
        el.style.transform = lift ? `translateY(${(-lift).toFixed(2)}px) scale(${(1 + 0.025 * p).toFixed(4)})` : '';
      });
    },
    setMascotHoverSmooth(p01) {
      if (!aiToggleBtn || STATE.design === 'vitrina') return;
      const p = Math.max(0, Math.min(1, p01 || 0));
      const art = aiToggleBtn.querySelector('.kb-assistant-toggle-art');
      const tip = aiToggleBtn.querySelector('.kb-assistant-toggle-tip');
      const m1 = aiToggleBtn.querySelector('.rgp2-m1');
      const m2 = aiToggleBtn.querySelector('.rgp2-m2');
      // Более заметная реакция манула (+20% масштаб, улыбка, блеск глаз и подсказка)
      if (art) {
        art.style.transform = `scale(${(1 + 0.2 * p).toFixed(4)})`;
        art.style.boxShadow = p > 0.02
          ? `0 0 0 1.5px color-mix(in srgb, var(--ms-primary) ${Math.round(45 * p)}%, var(--ms-border)), 0 ${(8 + 8 * p).toFixed(1)}px ${(20 + 14 * p).toFixed(1)}px color-mix(in srgb, var(--ms-primary) ${Math.round(18 + 18 * p)}%, transparent)`
          : '';
      }
      if (m1) m1.style.opacity = (1 - p).toFixed(3);
      if (m2) m2.style.opacity = p.toFixed(3);
      aiToggleBtn.querySelectorAll('.rgp2-iris').forEach((el) => { el.style.transform = `scale(${(1 + 0.14 * p).toFixed(3)})`; });
      aiToggleBtn.querySelectorAll('.rgp2-gt').forEach((el) => { el.style.transform = `scale(${(1 + 0.55 * p).toFixed(3)})`; });
      if (tip) {
        tip.style.opacity = p.toFixed(3);
        tip.style.visibility = p > 0.02 ? 'visible' : 'hidden';
        tip.style.transform = `translate3d(0, ${((1 - p) * 8).toFixed(2)}px, 0) scale(${(0.92 + 0.08 * p).toFixed(4)})`;
      }
    },
    setVitrinaModeSmooth(thumbPos, drawerP01, query) {
      if (!vtPill) return;
      const pos = Math.max(-0.04, Math.min(1.06, thumbPos || 0));
      const isAi = pos >= 0.45;
      vtPill.dataset.mode = isAi ? 'ai' : 'search';
      vtPill.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.searchMode === (isAi ? 'ai' : 'search')));
      });
      const th = vtPill.querySelector('.vt-mode-pill__thumb');
      if (th) th.style.transform = `translateX(${(pos * 100).toFixed(2)}%)`;
      if (homeSearchInput) {
        homeSearchInput.placeholder = isAi ? 'Спросите ИИ-помощника своими словами…' : 'Поиск по базе знаний';
      }
      const dp = Math.max(0, Math.min(1, drawerP01 || 0));
      if (aiDrawer) {
        aiDrawer.hidden = dp <= 0.005;
        if (dp > 0.005) {
          if (query) {
            document.getElementById('home-ai-q').textContent = query;
            const ansEl = document.getElementById('home-ai-ans');
            if (ansEl && AI_ANSWERS[query]) ansEl.innerHTML = AI_ANSWERS[query];
          }
          // Плавное раскрытие высоты контейнера (устраняет скачок карточек вниз на 105px!)
          aiDrawer.style.overflow = 'hidden';
          aiDrawer.style.maxHeight = `${(dp * 210).toFixed(1)}px`;
          aiDrawer.style.marginTop = `${(dp * 12).toFixed(1)}px`;
          aiDrawer.style.paddingTop = `${(dp * 14).toFixed(1)}px`;
          aiDrawer.style.paddingBottom = `${(dp * 14).toFixed(1)}px`;
          aiDrawer.style.borderWidth = dp < 0.08 ? '0px' : '1px';
          aiDrawer.style.opacity = Math.min(1, dp * 1.25).toFixed(3);
          aiDrawer.style.transform = `translateY(${((1 - dp) * -6).toFixed(2)}px)`;
        }
      }
    },
    setLightboxSmooth(p01) {
      const p = Math.max(0, Math.min(1, p01 || 0));
      if (!lightbox) return;
      lightbox.hidden = p <= 0.005;
      if (p > 0.005) {
        lightbox.style.opacity = p.toFixed(3);
        const card = lightbox.querySelector('.img-lightbox__card');
        if (card) card.style.transform = `translateY(${((1 - p) * 16).toFixed(2)}px) scale(${(0.93 + 0.07 * p).toFixed(4)})`;
      }
    },
    setStatusMenuSmooth(p01) {
      const p = Math.max(0, Math.min(1, p01 || 0));
      if (!stMenu) return;
      stMenu.hidden = p <= 0.005;
      stTrigger?.setAttribute('aria-expanded', String(p > 0.005));
      if (p > 0.005) {
        stMenu.style.opacity = p.toFixed(3);
        stMenu.style.transform = `translateY(${((1 - p) * -6).toFixed(2)}px) scale(${(0.97 + 0.03 * p).toFixed(4)})`;
      }
    },
    setScenarioResultSmooth(text, p01, reserve = false) {
      const box = document.getElementById('sim-result');
      const p = Math.max(0, Math.min(1, p01 || 0));
      if (!box) return;
      if (!reserve && (!text || p <= 0.005)) {
        box.hidden = true;
        box.style.visibility = '';
        return;
      }
      if (text) document.getElementById('sim-result-text').textContent = text;
      box.hidden = false;
      box.style.visibility = p <= 0.005 ? 'hidden' : 'visible';
      box.style.opacity = p.toFixed(3);
      box.style.transform = `translateY(${((1 - p) * 6).toFixed(2)}px)`;
    },
    setRowHover(idx) {
      document.querySelectorAll('#screen-home .us-row').forEach((el, i) => el.classList.toggle('is-hover', i === idx));
    },
    setKanbanHover(idx) {
      document.querySelectorAll('#hd-kanban-pane .queue-kanban__card').forEach((el, i) => el.classList.toggle('is-hover', i === idx));
    },
    setRouteHover(nodeId) {
      document.querySelectorAll('.rb-node').forEach((el) => el.classList.toggle('is-hover', el.dataset.nodeId === nodeId));
    },
    setMascotHover(on) {
      if (aiToggleBtn) aiToggleBtn.classList.toggle('is-hover', Boolean(on));
    },
    setMascotPhase(t) {
      const br = document.getElementById('mascot-br');
      const tl = document.getElementById('mascot-tl');
      const blL = document.getElementById('mascot-bl-l');
      const blR = document.getElementById('mascot-bl-r');
      if (br) {
        const s = 1 + 0.014 * (0.5 - 0.5 * Math.cos((t / 4) * Math.PI * 2));
        br.style.transform = `translateY(${(-0.4 * (s - 1) / 0.014).toFixed(2)}px) scale(${s.toFixed(4)})`;
      }
      if (tl) {
        const m = t % 8;
        const rot = m > 4.5 && m < 6.4 ? -3.2 * Math.sin(((m - 4.5) / 1.9) * Math.PI) : 0;
        tl.style.transform = `rotate(${rot.toFixed(2)}deg)`;
      }
      const m8 = t % 8;
      const sy = (m8 > 1.4 && m8 < 1.62) ? (1 - 0.9 * Math.sin(((m8 - 1.4) / 0.22) * Math.PI)) : 1;
      if (blL) blL.style.transform = `scaleY(${sy.toFixed(3)})`;
      if (blR) blR.style.transform = `scaleY(${sy.toFixed(3)})`;
    },
    setAssistantOpen(open, revealProgress = 1, query) {
      if (STATE.design === 'vitrina') {
        setHomeAiOpen(open, query);
        return;
      }
      setAssistantOpen(open, false, query);
      if (open && aiPane) {
        const p = Math.max(0, Math.min(1, revealProgress));
        if (p < 0.995) {
          const rect = aiPane.getBoundingClientRect();
          const reach = Math.hypot(rect.width || 380, rect.height || 760) + 12;
          const r = 34 + p * (reach - 34);
          aiPane.style.clipPath = `circle(${r.toFixed(1)}px at calc(100% - 56px) calc(100% - 56px))`;
        } else {
          aiPane.style.clipPath = '';
        }
      }
    },
    getScrollMax() { return Math.max(0, mainScroll.scrollHeight - mainScroll.clientHeight); },
    getState() { return { ...STATE }; },
  };
})();
