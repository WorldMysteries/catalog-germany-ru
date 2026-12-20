(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     Данные: сменяющиеся цитаты
     ------------------------------------------------------------------------ */
  const QUOTES_META = [
    { counter: "01 / 06", date: "Весна 1917", place: "Предисловие к роману" },
    { counter: "02 / 06", date: "Май 1917", place: "Блиндаж на передовой" },
    { counter: "03 / 06", date: "Лето 1917", place: "Сектор Ла-Мальмезон" },
    { counter: "04 / 06", date: "Осень 1917", place: "Воронка на ничейной земле" },
    { counter: "05 / 06", date: "Ноябрь 1918", place: "Компьенский лес" },
    { counter: "06 / 06", date: "Октябрь — ноябрь 1918", place: "Финальная сводка" },
  ];

  /* ------------------------------------------------------------------------
     Данные: фазы линии Западного фронта (viewBox 0 0 1000 562)
     ------------------------------------------------------------------------ */
  const FRONT_PHASES = {
    "1917": {
      label: "Весна 1917",
      note: "Укреплённая позиционная полоса от побережья Фландрии через Аррас, Ла-Мальмезон и Верден.",
      points: [
        [366, 116], [408, 158], [430, 218], [456, 286],
        [498, 358], [570, 384], [682, 356], [762, 426],
      ],
    },
    "1918-spring": {
      label: "Весна 1918",
      note: "Последнее крупное наступление на запад: выступы к Амьену, Компьену и Марне перед переломом.",
      points: [
        [364, 118], [398, 164], [414, 226], [386, 308],
        [434, 388], [538, 418], [664, 368], [758, 430],
      ],
    },
    "1918-nov": {
      label: "11 ноября 1918",
      note: "После осеннего отступления передовая откатилась к Арденнам и Мёзу к часу перемирия.",
      points: [
        [426, 106], [486, 164], [542, 224], [584, 282],
        [626, 326], [678, 352], [732, 396], [786, 438],
      ],
    },
  };

  /* ------------------------------------------------------------------------
     Данные: ключевые секторы и сцены на интерактивной карте
     ------------------------------------------------------------------------ */
  const MAP_LOCATIONS = [
    {
      id: "malmaison",
      name: "Ла-Мальмезон",
      type: "battle",
      typeLabel: "Линия фронта",
      date: "Май — октябрь 1917",
      coords: "49.46° с.ш., 3.49° в.д.",
      x: 498,
      y: 358,
      labelDx: 14,
      labelDy: 4,
      image: "./images/hero-trench.jpg",
      description:
        "Глубоко эшелонированные траншеи на гряде Шмен-де-Дам. Именно здесь недавние школьники впервые понимают, что реальная война — это не речи в классе, а мокрый мел, холод и бесконечный грохот артиллерии.",
      quote: "«Ураганный огонь стирает различие между днём и ночью, между вчера и завтра».",
    },
    {
      id: "ypres",
      name: "Ипр (Фландрия)",
      type: "battle",
      typeLabel: "Линия фронта",
      date: "Июль — ноябрь 1917",
      coords: "50.85° с.ш., 2.88° в.д.",
      x: 408,
      y: 162,
      labelDx: 14,
      labelDy: -6,
      image: "./images/gas-fog.jpg",
      description:
        "Равнина, превращённая непрерывными дождями и обстрелами в топкую трясину. Низкий утренний туман здесь нередко скрывал первые облака газовых атак над колючей проволокой.",
      quote: "«Над проволокой медленно ползёт тяжелый серо-зелёный дым, и мир сжимается до дыхания в маске».",
    },
    {
      id: "somme",
      name: "Сектор Соммы",
      type: "scene",
      typeLabel: "Ключевая сцена",
      date: "Осень 1917",
      coords: "49.90° с.ш., 2.69° в.д.",
      x: 432,
      y: 282,
      labelDx: -14,
      labelDy: -8,
      anchor: "end",
      image: "./images/no-mans-land.jpg",
      description:
        "Выжженная полоса ничейной земли с воронками, полными дождевой воды. Вспышки далёких осветительных ракет на миг вырывают из темноты обугленные стволы деревьев.",
      quote: "«Между двумя линиями окопов нет ни победителей, ни стран — только сырая земля и тишина после залпа».",
    },
    {
      id: "compiegne",
      name: "Компьенский лес",
      type: "rear",
      typeLabel: "Штабы и тыл",
      date: "8–11 ноября 1918",
      coords: "49.43° с.ш., 2.91° в.д.",
      x: 416,
      y: 394,
      labelDx: -14,
      labelDy: 16,
      anchor: "end",
      image: "./images/compiegne-train.jpg",
      description:
        "Тихая лесная поляна в утреннем осеннем тумане. В старинном штабном вагоне вдали от грязи окопов политики и генералы подписывают перемирие, пока на фронте ещё продолжаются бои.",
      quote: "«На бумаге война уже кончилась на рассвете, но до последнего солдата тишина дойдёт лишь через шесть часов».",
    },
    {
      id: "champagne",
      name: "Шампань",
      type: "scene",
      typeLabel: "Ключевая сцена",
      date: "Весна 1918",
      coords: "49.25° с.ш., 4.03° в.д.",
      x: 568,
      y: 382,
      labelDx: 14,
      labelDy: 18,
      image: "./images/crater-dawn.jpg",
      description:
        "Сектор изнурительных контратак и молчаливых рассветов над свежими воронками. Там, где вчера стоял строй, утром остаётся лишь серый туман и пробитая каска в мокрой траве.",
      quote: "«На передовой время измеряется не часами, а промежутками между свистом снарядов».",
    },
    {
      id: "verdun",
      name: "Верден и Мёз",
      type: "battle",
      typeLabel: "Линия фронта",
      date: "Лето — осень 1918",
      coords: "49.16° с.ш., 5.38° в.д.",
      x: 682,
      y: 356,
      labelDx: 14,
      labelDy: -6,
      image: "./images/no-mans-land.jpg",
      description:
        "Один из самых тяжёлых и символичных узлов Западного фронта. Изрытые холмы вдоль реки Мёз стали олицетворением войны на истощение, не знающей жалости.",
      quote: "«Земля здесь перепахана железом так глубоко, что на ней больше не помнят запаха лета».",
    },
    {
      id: "ardennes",
      name: "Тыловые Арденны",
      type: "rear",
      typeLabel: "Штабы и тыл",
      date: "Осень 1918",
      coords: "49.76° с.ш., 4.95° в.д.",
      x: 634,
      y: 244,
      labelDx: 14,
      labelDy: -4,
      image: "./images/compiegne-train.jpg",
      description:
        "Прифронтовая зона отдыха, пересыльные лагеря и штабы снабжения. Недолгие часы покоя, когда можно снять сырую шинель, написать письмо домой и вспомнить вкус тёплого хлеба.",
      quote: "«Самая великая роскошь на свете — целая ночь сна под крышей, которая не дрожит от разрывов».",
    },
  ];

  /* ------------------------------------------------------------------------
     Данные: галерея кадров
     ------------------------------------------------------------------------ */
  const FILM_FRAMES = [
    {
      fig: "Кадр 01",
      title: "Траншея на рассвете",
      meta: "Акт I · Май 1917 · Широкий план",
      desc: "Мокрые дощатые настилы, глина по колено и холодный туман, скрывающий передовую всего в нескольких шагах впереди.",
      image: "./images/hero-trench.jpg",
      lead: true,
    },
    {
      fig: "Кадр 02",
      title: "Ничейная земля",
      meta: "Акт II · Осветительная ракета",
      desc: "Тлеющие остовы деревьев и чёрная вода воронок, в которой на несколько секунд отражается тревожный янтарный свет.",
      image: "./images/no-mans-land.jpg",
      lead: false,
    },
    {
      fig: "Кадр 03",
      title: "Дым над проволокой",
      meta: "Акт II · Ожидание атаки",
      desc: "Тишина перед началом газовой волны: силуэты укреплений тонут в плотной холодной мгле голубых сумерек.",
      image: "./images/gas-fog.jpg",
      lead: false,
    },
    {
      fig: "Кадр 04",
      title: "Вагон в Компьенском лесу",
      meta: "Акт III · 11 ноября 1918",
      desc: "Осеннее спокойствие старинного вагона вдали от фронта — резкий контраст с последними часами войны в окопах.",
      image: "./images/compiegne-train.jpg",
      lead: false,
    },
    {
      fig: "Кадр 05",
      title: "Тишина после бури",
      meta: "Финал · Октябрь — ноябрь 1918",
      desc: "Утренний свет пробивается сквозь свинцовые тучи над воронкой. Одна забытая каска говорит больше любой сводки.",
      image: "./images/crater-dawn.jpg",
      lead: false,
    },
  ];

  /* ------------------------------------------------------------------------
     Данные: хроника 1917–1918
     ------------------------------------------------------------------------ */
  const TIMELINE_EVENTS = [
    {
      date: "Февраль 1917",
      title: "Призыв школьного класса",
      text: "Под впечатлением пафосных речей учителя Канторека вчерашние гимназисты добровольно идут на сборный пункт, уверенные, что война окажется коротким и славным испытанием.",
      excerpt: "«В восемнадцать лет мир казался нам огромным и простым, пока на вокзале не закрылись двери теплушки».",
    },
    {
      date: "Май 1917",
      title: "Первые дни в секторе Ла-Мальмезон",
      text: "Романтические иллюзии рассыпаются в первую же ночь под ураганным огнём. Выживание становится ремеслом, которому новобранцев учат старые солдаты во главе с Качинским.",
      excerpt: "«Мы научились узнавать калибр снаряда по звуку раньше, чем успевали испугаться».",
    },
    {
      date: "Осень 1917",
      title: "Ночь в воронке на ничейной земле",
      text: "Сбившись с дороги во время вылазки, Пауль Боймер оказывается лицом к лицу с французским солдатом в одной воронке. Враг перестаёт быть безликим словом из газет.",
      excerpt: "«Только когда он замолк, я понял: он точно такой же ремесленник, сын и отец, как я».",
    },
    {
      date: "Весна 1918",
      title: "Истощение и последние наступления",
      text: "Нехватка еды, обуви и подкреплений превращает каждый бой в изнурительное испытание. Один за другим уходят товарищи, с которыми начинался этот путь.",
      excerpt: "«Каждое утро на перекличке становится всё короче, но в сводках по-прежнему тихо и гладко».",
    },
    {
      date: "11 ноября 1918, 05:00",
      title: "Подписание перемирия в Компьене",
      text: "В лесном вагоне под Компьеном делегации подписывают условия прекращения огня. Вступление перемирия в силу назначено ровно на одиннадцать часов утра.",
      excerpt: "«На часах было пять утра, и до тишины оставалось ещё шесть бессмысленных часов».",
    },
    {
      date: "11 ноября 1918, 11:00",
      title: "Без перемен",
      text: "Когда по всему фронту наконец стихает канонада, история сохраняет лишь одну короткую сухую строку в вечерней сводке главного штаба.",
      excerpt: "«На Западном фронте без перемен».",
    },
  ];

  /* ------------------------------------------------------------------------
     Элементы интерфейса
     ------------------------------------------------------------------------ */
  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress-bar");
  const heroImg = document.getElementById("hero-img");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  /* ------------------------------------------------------------------------
     Мобильное меню
     ------------------------------------------------------------------------ */
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileMenu.hidden = expanded;
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileMenu.hidden = true;
      });
    });
  }

  /* ------------------------------------------------------------------------
     Прокрутка: шапка, прогресс и лёгкий параллакс
     ------------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll(".site-nav a"));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  function onScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 40);
    }

    if (progressBar) {
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (heroImg && !reducedMotion && scrollY < window.innerHeight * 1.2) {
      heroImg.style.transform = `scale(1.03) translateY(${(scrollY * 0.14).toFixed(1)}px)`;
    }

    // Подсветка активного пункта навигации
    let currentId = "";
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.35 && rect.bottom >= window.innerHeight * 0.2) {
        currentId = "#" + sec.id;
      }
    });
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === currentId);
    });
  }

  let scrollTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(() => {
          onScroll();
          scrollTicking = false;
        });
      }
    },
    { passive: true }
  );
  onScroll();

  /* ------------------------------------------------------------------------
     Сменяющиеся при прокрутке цитаты
     ------------------------------------------------------------------------ */
  const quotesSection = document.getElementById("quotes");
  const quoteSlides = Array.from(document.querySelectorAll(".quote-slide"));
  const quoteBgs = Array.from(document.querySelectorAll(".quote-bg"));
  const quoteRailBtns = Array.from(document.querySelectorAll(".quote-rail-btn"));
  const quoteCounter = document.getElementById("quote-counter");
  const quoteDate = document.getElementById("quote-date");
  const quotePlace = document.getElementById("quote-place");
  const scrollSteps = Array.from(document.querySelectorAll(".scroll-step"));

  let activeQuoteIndex = 0;

  function setActiveQuote(index) {
    if (index === activeQuoteIndex && quoteSlides[index]?.classList.contains("is-active")) {
      return;
    }
    activeQuoteIndex = index;

    quoteSlides.forEach((slide, idx) => {
      slide.classList.toggle("is-active", idx === index);
      slide.classList.toggle("is-past", idx < index);
    });

    quoteBgs.forEach((bg, idx) => {
      bg.classList.toggle("is-active", idx === index);
    });

    quoteRailBtns.forEach((btn, idx) => {
      const active = idx === index;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    const meta = QUOTES_META[index];
    if (meta) {
      if (quoteCounter) quoteCounter.textContent = meta.counter;
      if (quoteDate) quoteDate.textContent = meta.date;
      if (quotePlace) quotePlace.textContent = meta.place;
    }
  }

  if ("IntersectionObserver" in window && scrollSteps.length) {
    const stepObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step"));
            if (!Number.isNaN(idx)) {
              setActiveQuote(idx);
            }
          }
        });
      },
      {
        rootMargin: "-42% 0px -42% 0px",
        threshold: 0.01,
      }
    );

    scrollSteps.forEach((step) => stepObserver.observe(step));
  }

  quoteRailBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-jump"));
      if (Number.isNaN(idx)) return;
      setActiveQuote(idx);

      if (quotesSection) {
        const top = quotesSection.offsetTop;
        const stepHeight = quotesSection.offsetHeight / QUOTES_META.length;
        window.scrollTo({
          top: top + idx * stepHeight + 24,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
    });
  });

  /* ------------------------------------------------------------------------
     Интерактивная карта Западного фронта
     ------------------------------------------------------------------------ */
  const mapMarkersGroup = document.getElementById("map-markers");
  const frontlinePath = document.getElementById("frontline-path");
  const frontlineGlow = document.getElementById("frontline-glow");
  const phaseLabel = document.getElementById("phase-label");
  const phaseNote = document.getElementById("phase-note");
  const mapTooltip = document.getElementById("map-tooltip");
  const mapFrame = document.getElementById("map-frame");

  const dossierImg = document.getElementById("dossier-img");
  const dossierType = document.getElementById("dossier-type");
  const dossierCoords = document.getElementById("dossier-coords");
  const dossierTitle = document.getElementById("dossier-title");
  const dossierDate = document.getElementById("dossier-date");
  const dossierText = document.getElementById("dossier-text");
  const dossierQuote = document.getElementById("dossier-quote");
  const dossierIndex = document.getElementById("dossier-index");
  const dossierPrev = document.getElementById("dossier-prev");
  const dossierNext = document.getElementById("dossier-next");

  let activePhase = "1917";
  let activeFilter = "all";
  let selectedLocationId = MAP_LOCATIONS[0].id;

  function getFilteredLocations() {
    if (activeFilter === "all") return MAP_LOCATIONS;
    return MAP_LOCATIONS.filter((loc) => loc.type === activeFilter);
  }

  let currentFrontPoints = FRONT_PHASES["1917"].points.map((pt) => [pt[0], pt[1]]);
  let frontlineAnimId = 0;

  function pointsToPath(pts) {
    return pts
      .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
      .join(" ");
  }

  function applyFrontlinePath(pts) {
    const d = pointsToPath(pts);
    if (frontlinePath) frontlinePath.setAttribute("d", d);
    if (frontlineGlow) frontlineGlow.setAttribute("d", d);
  }

  function animateFrontlineTo(targetPoints) {
    if (frontlineAnimId) cancelAnimationFrame(frontlineAnimId);
    if (reducedMotion) {
      currentFrontPoints = targetPoints.map((pt) => [pt[0], pt[1]]);
      applyFrontlinePath(currentFrontPoints);
      return;
    }

    const startPoints = currentFrontPoints.map((pt) => [pt[0], pt[1]]);
    const duration = 560;
    const startTime = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      currentFrontPoints = startPoints.map((pt, idx) => [
        pt[0] + (targetPoints[idx][0] - pt[0]) * eased,
        pt[1] + (targetPoints[idx][1] - pt[1]) * eased,
      ]);
      applyFrontlinePath(currentFrontPoints);
      if (t < 1) {
        frontlineAnimId = requestAnimationFrame(frame);
      } else {
        frontlineAnimId = 0;
      }
    }

    frontlineAnimId = requestAnimationFrame(frame);
  }

  function updatePhase(phaseKey) {
    const phase = FRONT_PHASES[phaseKey];
    if (!phase) return;
    activePhase = phaseKey;

    animateFrontlineTo(phase.points);
    if (phaseLabel) phaseLabel.textContent = phase.label;
    if (phaseNote) phaseNote.textContent = phase.note;

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-phase") === phaseKey);
    });
  }

  function renderDossier(locationId) {
    const visible = getFilteredLocations();
    const loc = visible.find((item) => item.id === locationId) || visible[0] || MAP_LOCATIONS[0];
    selectedLocationId = loc.id;

    const idx = visible.findIndex((item) => item.id === loc.id);
    if (dossierImg) {
      dossierImg.src = loc.image;
      dossierImg.alt = `${loc.name} — архивная иллюстрация`;
    }
    if (dossierType) dossierType.textContent = loc.typeLabel;
    if (dossierCoords) dossierCoords.textContent = loc.coords;
    if (dossierTitle) dossierTitle.textContent = loc.name;
    if (dossierDate) dossierDate.textContent = loc.date;
    if (dossierText) dossierText.textContent = loc.description;
    if (dossierQuote) dossierQuote.textContent = loc.quote;
    if (dossierIndex) dossierIndex.textContent = `${idx + 1} / ${visible.length}`;

    document.querySelectorAll(".map-marker").forEach((marker) => {
      marker.classList.toggle("is-active", marker.getAttribute("data-id") === loc.id);
    });
  }

  function showTooltip(event, loc) {
    if (!mapTooltip || !mapFrame) return;
    const rect = mapFrame.getBoundingClientRect();
    const x = Math.min(rect.width - 210, Math.max(12, event.clientX - rect.left + 14));
    const y = Math.min(rect.height - 64, Math.max(12, event.clientY - rect.top - 48));

    mapTooltip.innerHTML = "";
    const title = document.createElement("strong");
    title.textContent = loc.name;
    const sub = document.createElement("span");
    sub.className = "tt-sub";
    sub.textContent = `${loc.typeLabel} · ${loc.date}`;
    mapTooltip.appendChild(title);
    mapTooltip.appendChild(sub);

    mapTooltip.style.left = `${x}px`;
    mapTooltip.style.top = `${y}px`;
    mapTooltip.hidden = false;
  }

  function hideTooltip() {
    if (mapTooltip) mapTooltip.hidden = true;
  }

  function renderMapMarkers() {
    if (!mapMarkersGroup) return;
    mapMarkersGroup.innerHTML = "";

    const visible = getFilteredLocations();
    const svgNS = "http://www.w3.org/2000/svg";

    visible.forEach((loc) => {
      const g = document.createElementNS(svgNS, "g");
      g.setAttribute("class", `map-marker${loc.id === selectedLocationId ? " is-active" : ""}`);
      g.setAttribute("data-id", loc.id);
      g.setAttribute("data-type", loc.type);
      g.setAttribute("transform", `translate(${loc.x}, ${loc.y})`);
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${loc.name}: ${loc.typeLabel}`);

      const hit = document.createElementNS(svgNS, "circle");
      hit.setAttribute("class", "marker-hit");
      hit.setAttribute("r", "22");

      const ring = document.createElementNS(svgNS, "circle");
      ring.setAttribute("class", "marker-ring");
      ring.setAttribute("r", "9.5");

      const core = document.createElementNS(svgNS, "circle");
      core.setAttribute("class", "marker-core");
      core.setAttribute("r", "3.6");

      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("class", "marker-label");
      label.setAttribute("x", String(loc.labelDx ?? 14));
      label.setAttribute("y", String(loc.labelDy ?? 4));
      label.setAttribute("filter", "url(#label-shadow)");
      if (loc.anchor) label.setAttribute("text-anchor", loc.anchor);
      label.textContent = loc.name;

      g.appendChild(hit);
      g.appendChild(ring);
      g.appendChild(core);
      g.appendChild(label);

      g.addEventListener("click", () => {
        renderDossier(loc.id);
      });

      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          renderDossier(loc.id);
        }
      });

      g.addEventListener("pointermove", (e) => showTooltip(e, loc));
      g.addEventListener("pointerleave", hideTooltip);

      mapMarkersGroup.appendChild(g);
    });

    if (!visible.some((loc) => loc.id === selectedLocationId) && visible.length) {
      selectedLocationId = visible[0].id;
    }
    renderDossier(selectedLocationId);
  }

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      updatePhase(btn.getAttribute("data-phase"));
    });
  });

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.getAttribute("data-filter") || "all";
      document.querySelectorAll(".filter-btn").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
      renderMapMarkers();
    });
  });

  if (dossierPrev) {
    dossierPrev.addEventListener("click", () => {
      const visible = getFilteredLocations();
      const idx = visible.findIndex((item) => item.id === selectedLocationId);
      const nextIdx = (idx - 1 + visible.length) % visible.length;
      renderDossier(visible[nextIdx].id);
    });
  }

  if (dossierNext) {
    dossierNext.addEventListener("click", () => {
      const visible = getFilteredLocations();
      const idx = visible.findIndex((item) => item.id === selectedLocationId);
      const nextIdx = (idx + 1) % visible.length;
      renderDossier(visible[nextIdx].id);
    });
  }

  applyFrontlinePath(currentFrontPoints);
  if (phaseLabel) phaseLabel.textContent = FRONT_PHASES[activePhase].label;
  if (phaseNote) phaseNote.textContent = FRONT_PHASES[activePhase].note;
  renderMapMarkers();

  /* ------------------------------------------------------------------------
     Галерея кадров и просмотрщик
     ------------------------------------------------------------------------ */
  const framesGrid = document.getElementById("frames-grid");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxKicker = document.getElementById("lightbox-kicker");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxDesc = document.getElementById("lightbox-desc");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  let activeLightboxIndex = 0;

  function openLightbox(index) {
    if (!lightbox) return;
    activeLightboxIndex = (index + FILM_FRAMES.length) % FILM_FRAMES.length;
    const frame = FILM_FRAMES[activeLightboxIndex];

    if (lightboxImg) {
      lightboxImg.src = frame.image;
      lightboxImg.alt = frame.title;
    }
    if (lightboxKicker) lightboxKicker.textContent = `${frame.fig} · ${frame.meta}`;
    if (lightboxTitle) lightboxTitle.textContent = frame.title;
    if (lightboxDesc) lightboxDesc.textContent = frame.desc;

    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  if (framesGrid) {
    FILM_FRAMES.forEach((frame, index) => {
      const figure = document.createElement("figure");
      figure.className = `frame-card${frame.lead ? " is-lead" : ""}`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "frame-button";
      btn.setAttribute("aria-label", `Открыть кадр: ${frame.title}`);

      const img = document.createElement("img");
      img.src = frame.image;
      img.alt = frame.title;
      img.loading = "lazy";
      img.setAttribute("referrerpolicy", "no-referrer");
      btn.appendChild(img);

      btn.addEventListener("click", () => openLightbox(index));

      const caption = document.createElement("figcaption");
      caption.className = "frame-caption";

      const meta = document.createElement("div");
      meta.className = "frame-meta";
      meta.innerHTML = `<span class="mono-num">${frame.fig}</span><span aria-hidden="true">·</span><span>${frame.meta}</span>`;

      const title = document.createElement("h3");
      title.className = "frame-title";
      title.textContent = frame.title;

      const desc = document.createElement("p");
      desc.className = "frame-desc";
      desc.textContent = frame.desc;

      caption.appendChild(meta);
      caption.appendChild(title);
      caption.appendChild(desc);

      figure.appendChild(btn);
      figure.appendChild(caption);
      framesGrid.appendChild(figure);
    });
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxBackdrop) lightboxBackdrop.addEventListener("click", closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", () => openLightbox(activeLightboxIndex - 1));
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", () => openLightbox(activeLightboxIndex + 1));
  }

  document.addEventListener("keydown", (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(activeLightboxIndex - 1);
    if (e.key === "ArrowRight") openLightbox(activeLightboxIndex + 1);
  });

  /* ------------------------------------------------------------------------
     Хроника 1917–1918 (раскрывающиеся строки)
     ------------------------------------------------------------------------ */
  const timelineList = document.getElementById("timeline-list");
  if (timelineList) {
    TIMELINE_EVENTS.forEach((event, idx) => {
      const row = document.createElement("div");
      row.className = "timeline-row";

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "timeline-trigger";
      const isOpen = idx === 0;
      trigger.setAttribute("aria-expanded", String(isOpen));

      const dateSpan = document.createElement("span");
      dateSpan.className = "timeline-date";
      dateSpan.textContent = event.date;

      const heading = document.createElement("span");
      heading.className = "timeline-heading";
      heading.textContent = event.title;

      const toggleLabel = document.createElement("span");
      toggleLabel.className = "timeline-toggle-label";
      toggleLabel.textContent = isOpen ? "Свернуть" : "Подробнее";

      trigger.appendChild(dateSpan);
      trigger.appendChild(heading);
      trigger.appendChild(toggleLabel);

      const panel = document.createElement("div");
      panel.className = "timeline-panel";
      panel.hidden = !isOpen;

      const body = document.createElement("div");
      body.className = "timeline-panel-body";

      const p = document.createElement("p");
      p.textContent = event.text;

      const excerpt = document.createElement("p");
      excerpt.className = "timeline-excerpt";
      excerpt.textContent = event.excerpt;

      body.appendChild(p);
      body.appendChild(excerpt);
      panel.appendChild(body);

      trigger.addEventListener("click", () => {
        const currentlyOpen = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!currentlyOpen));
        panel.hidden = currentlyOpen;
        toggleLabel.textContent = currentlyOpen ? "Подробнее" : "Свернуть";
      });

      row.appendChild(trigger);
      row.appendChild(panel);
      timelineList.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------------
     Тихий атмосферный дождь и ветер (синтез в браузере по желанию)
     ------------------------------------------------------------------------ */
  const soundToggle = document.getElementById("sound-toggle");
  const soundLabel = document.getElementById("sound-label");
  let audioCtx = null;
  let masterGain = null;
  let soundOn = false;

  function initAmbientSound() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(audioCtx.destination);

    // Мягкий шум дождя и сырого ветра
    const bufferSize = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 1.8;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;

    // Лёгкое «дыхание» ветра
    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(masterGain);

    noise.start();
    lfo.start();
    return true;
  }

  if (soundToggle && soundLabel) {
    soundToggle.addEventListener("click", () => {
      if (!soundOn) {
        if (!audioCtx && !initAmbientSound()) {
          soundLabel.textContent = "Звук недоступен";
          return;
        }
        if (audioCtx.state === "suspended") {
          audioCtx.resume();
        }
        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(0.18, now + 0.9);
        soundOn = true;
        soundToggle.setAttribute("aria-pressed", "true");
        soundLabel.textContent = "Звук фронта: вкл";
      } else {
        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
        soundOn = false;
        soundToggle.setAttribute("aria-pressed", "false");
        soundLabel.textContent = "Звук фронта: выкл";
      }
    });
  }

  /* ------------------------------------------------------------------------
     Тончайший дрейф пепла и мороси
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("ash-canvas");
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];

    function resizeCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      const count = Math.min(34, Math.max(14, Math.floor(width / 46)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.5,
        vx: Math.random() * 0.25 + 0.08,
        vy: Math.random() * 0.45 + 0.18,
        alpha: Math.random() * 0.28 + 0.08,
      }));
    }

    function animateAsh() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > height + 8) {
          p.y = -8;
          p.x = Math.random() * width;
        }
        if (p.x > width + 8) {
          p.x = -8;
        }
        ctx.fillStyle = `rgba(222, 212, 192, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(animateAsh);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });
    requestAnimationFrame(animateAsh);
  }
})();
