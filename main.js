// HookMe — main.js
// Страница полностью работает без JS: сцены описаны в CSS, а их базовое состояние — финальное.
// Здесь только то, что CSS сам не умеет: связать шаги сцен между собой.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Яндекс Метрика ----------
// Номер счётчика — сюда. Пока 0, Метрика не загружается.
const METRIKA_ID = 0;

if (METRIKA_ID) {
  // официальный код Метрики, грузится после загрузки страницы, чтобы не тормозить первый экран
  window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
  window.ym.l = Date.now();
  window.addEventListener('load', () => {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(script);
  });
  window.ym(METRIKA_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });

  // цели: клик по любой кнопке в бота — цель с именем метки (site_hero, site_story, …)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="start=site_"]');
    if (!link) return;
    const tag = new URL(link.href).searchParams.get('start');
    window.ym(METRIKA_ID, 'reachGoal', tag);
  });
}

// ---------- Плашка о cookies ----------
const cookie = document.getElementById('cookie');

if (cookie) {
  let seen = false;
  try { seen = localStorage.getItem('hm-cookie') === 'ok'; } catch (e) { /* хранилище недоступно — просто покажем */ }
  if (!seen) cookie.hidden = false;
  cookie.querySelector('.cookie-ok').addEventListener('click', () => {
    cookie.hidden = true;
    try { localStorage.setItem('hm-cookie', 'ok'); } catch (e) { /* ничего */ }
  });
}

// ---------- Первый экран: кивок стрелки в кнопке, когда сцена в телефоне закончилась ----------
// Последний шаг сцены — ⭐ ложится на лучший ответ. Как только его анимация закончилась,
// стрелка в главной кнопке один раз мягко сдвигается вправо и возвращается.
const heroStar = document.querySelector('.hero .tg-body .star');
const heroCta = document.querySelector('.cta-hero');

if (heroStar && heroCta && !reduceMotion) {
  heroStar.addEventListener('animationend', () => {
    heroCta.classList.add('is-nudge');
  }, { once: true });
  // класс снимаем после кивка, чтобы анимация не повторилась при перерисовке
  heroCta.addEventListener('animationend', () => heroCta.classList.remove('is-nudge'), { once: true });
}

// ---------- Закреплённая кнопка на телефоне ----------
// Видна, когда на экране нет ни первого экрана, ни другой кнопки, ни финала, ни подвала.
// Поднимается над плашкой cookies, пока та открыта.
const sticky = document.querySelector('.sticky-cta');

const setCookieOffset = () => {
  const open = cookie && !cookie.hidden;
  document.documentElement.style.setProperty('--cookie-h', open ? cookie.offsetHeight + 12 + 'px' : '0px');
};

if (sticky && 'IntersectionObserver' in window) {
  sticky.hidden = false;
  sticky.inert = true;
  setCookieOffset();
  if (cookie) cookie.querySelector('.cookie-ok').addEventListener('click', setCookieOffset);

  const onScreen = new Set();
  const update = () => {
    const show = onScreen.size === 0;
    sticky.classList.toggle('is-shown', show);
    sticky.inert = !show;
  };
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) onScreen.add(entry.target);
      else onScreen.delete(entry.target);
    }
    update();
  });
  document.querySelectorAll('.hero, .final, .foot, main .cta').forEach((el) => io.observe(el));
}

// ---------- «Другие ситуации»: вкладки ----------
// Без JS все четыре ситуации видны подряд. С JS — вкладки: клик или стрелки ←/→, Home/End.
const tabsRoot = document.querySelector('.cases');

if (tabsRoot) {
  const tabs = [...tabsRoot.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

  // высота самой длинной текстовой ситуации — чтобы при переключении ничего не прыгало.
  // Вкладка с фото выше остальных; её не считаем, иначе под короткими вкладками будет пустота.
  const tallest = Math.max(...panels.filter((panel) => !panel.querySelector('.case-photo')).map((panel) => panel.offsetHeight));
  tabsRoot.style.setProperty('--case-h', tallest + 'px');
  tabsRoot.classList.add('tabs-on');

  const select = (index, focus) => {
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', on);
      tab.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
    if (focus) tabs[index].focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i, false));
    tab.addEventListener('keydown', (e) => {
      const last = tabs.length - 1;
      const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(next, true);
    });
  });
  select(0, false);
}

// ---------- Сцены по прокрутке: «Сорвалась» и «Перемотка» ----------
// .armed — сцена ждёт (то, что появится, спрятано), .is-play — секция на экране, сцена идёт один раз.
const scenes = document.querySelectorAll('.fail, .rewind');

if (scenes.length && !reduceMotion && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-play');
      io.unobserve(entry.target);
    }
  }, { threshold: 0.35 });

  scenes.forEach((scene) => {
    scene.classList.add('armed');
    io.observe(scene);
  });
}
