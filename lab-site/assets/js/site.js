/* Shared navigation, homepage scroll position and explicit clipboard actions. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const header = document.querySelector('[data-header]');
  const button = document.querySelector('[data-menu]');
  const nav = document.getElementById('site-nav');
  const groups = Array.from(document.querySelectorAll('[data-nav-group]'));
  const isHome = document.body.dataset.page === 'home';
  const normalize = path => path.replace(/\/index\.html$/, '/') || '/';
  function setGroup(group, open) {
    const toggle = group.querySelector('[data-nav-toggle]');
    const submenu = group.querySelector('.nav-submenu');
    if (!toggle || !submenu) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', (open ? '收起' : '展开') + toggle.dataset.label);
    submenu.hidden = !open;
  }
  function closeGroups() { groups.forEach(group => setGroup(group, false)); }
  function setMenu(open) {
    if (!header || !button) return;
    header.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
    if (!open) closeGroups();
  }
  button?.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
  groups.forEach(group => group.querySelector('[data-nav-toggle]')?.addEventListener('click', () => {
    const open = group.querySelector('[data-nav-toggle]').getAttribute('aria-expanded') !== 'true';
    closeGroups();
    setGroup(group, open);
  }));

  // 桌面端：鼠标悬停自动展开下拉菜单
  if (window.matchMedia('(hover: hover) and (min-width: 761px)').matches) {
    let hoverTimer;
    groups.forEach(group => {
      group.addEventListener('mouseenter', () => {
        window.clearTimeout(hoverTimer);
        closeGroups();
        setGroup(group, true);
      });
      group.addEventListener('mouseleave', () => {
        hoverTimer = window.setTimeout(() => setGroup(group, false), 120);
      });
    });
  }
  nav?.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    setMenu(false);
    if (link.hash && normalize(link.pathname) === normalize(location.pathname)) {
      const section = document.getElementById(link.hash.slice(1));
      if (section) { section.setAttribute('tabindex', '-1'); section.focus({ preventScroll: true }); }
    }
  });
  document.addEventListener('click', event => {
    if (header && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openGroup = groups.find(group => group.querySelector('[data-nav-toggle]')?.getAttribute('aria-expanded') === 'true');
    if (openGroup) { setGroup(openGroup, false); openGroup.querySelector('[data-nav-toggle]').focus(); }
    else if (button?.getAttribute('aria-expanded') === 'true') { setMenu(false); button.focus(); }
  });
  window.matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));
  function setCurrent(section) {
    header?.querySelectorAll('a[data-section]').forEach(link => {
      if (link.dataset.section === section) link.setAttribute('aria-current', isHome ? 'location' : 'page');
      else link.removeAttribute('aria-current');
    });
    header?.querySelectorAll('a[data-category]').forEach(link => {
      if (!isHome && link.dataset.category === document.body.dataset.category) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  if (isHome) {
    const sections = Array.from(document.querySelectorAll('main [data-nav-section]'));
    let queued = false;
    function updateFromScroll() {
      queued = false;
      const marker = (header?.getBoundingClientRect().height || 0) + 36;
      let current = 'top';
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= marker) current = section.dataset.navSection;
      }
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections.at(-1)?.dataset.navSection || current;
      }
      setCurrent(current);
    }
    const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(updateFromScroll); } };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    window.addEventListener('load', schedule);
    updateFromScroll();
  } else setCurrent(document.body.dataset.navSection || '');
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = String(new Date().getFullYear()); });
  document.querySelectorAll('[data-copy-wechat]').forEach(copyButton => {
    copyButton.addEventListener('click', async () => {
      const feedback = copyButton.closest('.wechat-science')?.querySelector('[data-wechat-feedback]');
      try {
        await navigator.clipboard.writeText(copyButton.dataset.copyWechat);
        if (feedback) feedback.textContent = copyButton.dataset.copySuccess || '已复制，可在微信中搜索并关注。';
      } catch {
        if (feedback) feedback.textContent = copyButton.dataset.copyFallback
          ? `${copyButton.dataset.copyFallback} ${copyButton.dataset.copyWechat}`
          : '请选中或长按上方公众号名称，复制后在微信中搜索。';
      }
    });
  });

  // 滚动进入视口时淡入（渐进增强：无 JS 时内容照常显示）
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealTargets = document.querySelectorAll(
    'main .news-item, main .archive-entry, main .person, main .platform-entry, main .research-item, ' +
    'main .science-series-mini, main .science-faq, main .about-grid, main .contact-grid, ' +
    'main .article-body > p, main .article-figure, main .article-reference, main .article-about'
  );
  if (!reduceMotion && 'IntersectionObserver' in window && revealTargets.length) {
    const viewportHeight = window.innerHeight || 800;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    revealTargets.forEach((element, index) => {
      if (element.getBoundingClientRect().top > viewportHeight * 0.92) {
        element.classList.add('reveal');
        element.style.transitionDelay = (index % 3) * 60 + 'ms';
        observer.observe(element);
      }
    });
  }

  // 悬浮「返回顶部」按钮
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', '返回顶部');
  toTop.innerHTML = '<span aria-hidden="true">↑</span>';
  document.body.appendChild(toTop);
  const syncToTop = () => toTop.classList.toggle('is-visible', window.scrollY > 600);
  window.addEventListener('scroll', syncToTop, { passive: true });
  syncToTop();
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
})();
