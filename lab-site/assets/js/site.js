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

  // 站内搜索
  const SEARCH_INDEX = [
    { t: "首页", d: "成都理工大学地震研究中心：中心概况、科研快报、学术交流、地震科普", u: "/", k: "首页 中心 地震研究中心 概况" },
    { t: "科研快报", d: "论文成果、研究方法与学术进展", u: "/research-bulletin/", k: "科研 快报 论文 成果 期刊" },
    { t: "利用环境地震噪声实现滑坡降雨入渗过程的四维成像", d: "环境地震噪声监测、滑坡内部波速变化四维成像", u: "/research-bulletin/rainfall-landslide-4d-imaging/", k: "滑坡 降雨 入渗 四维成像 噪声 Geophysical Journal International" },
    { t: "基于矿物电导率揭示下地幔铁含量不均一性新机制", d: "矿物电导率实验与全球地磁观测研究下地幔铁含量", u: "/research-bulletin/mantle-iron-heterogeneity/", k: "下地幔 铁含量 电导率 Science Advances" },
    { t: "氢增强矿物晶界导电为跨岩石圈剪切带高导电异常提供新解释", d: "分子动力学模拟研究氢对橄榄石晶界导电的影响", u: "/research-bulletin/hydrogen-grain-boundary/", k: "氢 晶界 导电 剪切带 Geophysical Research Letters" },
    { t: "利用计算机视觉迁移学习实现微地震事件实时检测", d: "YOLOv5-Msed 多台站微地震事件检测方法", u: "/research-bulletin/microseismic-detection/", k: "微地震 检测 深度学习 YOLO 计算机视觉" },
    { t: "学术交流", d: "地球物理学论坛与学术活动", u: "/lab-news/", k: "学术 交流 论坛 报告" },
    { t: "地球物理学论坛第 10 期：月基引力波响应模拟与放大潜力评估", d: "张磊副研究员介绍基于谱元法的月球引力波响应模拟", u: "/lab-news/lunar-gravitational-wave-2026/", k: "论坛 第十期 月基 引力波 张磊 209" },
    { t: "地球物理学论坛第 9 期：GeoEast 国产大型物探软件平台研究与发展", d: "文佳敏高级工程师介绍 GeoEast 软件平台", u: "/lab-news/geoeast-ieco-2026/", k: "论坛 第九期 GeoEast 软件 文佳敏 208" },
    { t: "地球物理学论坛第 8 期：青藏高原及邻区壳幔结构、过程与地震活动", d: "鲍学伟研究员介绍壳幔速度与各向异性成像", u: "/lab-news/tibetan-plateau-crust-mantle/", k: "论坛 第八期 青藏高原 壳幔 鲍学伟 207" },
    { t: "地球物理学论坛第 7 期：分布式光纤传感技术及应用", d: "王宝善教授介绍分布式光纤传感原理与应用", u: "/lab-news/distributed-fiber-sensing/", k: "论坛 第七期 光纤 传感 王宝善 206" },
    { t: "地震科普", d: "公众号「熊猫震话」的地震科普系列与地震公开课", u: "/earthquake-science/", k: "科普 熊猫震话 公开课 地震烈度 震级 断裂带" },
    { t: "科学传播", d: "学术交流与地震科普栏目入口", u: "/science/", k: "科学 传播 栏目" },
    { t: "人才培养", d: "《地震学》一流课程与虚拟仿真实验", u: "/education/", k: "人才 培养 课程 教学 虚拟仿真" },
    { t: "新闻资讯", d: "大震信息与地震目录入口", u: "/news/", k: "新闻 资讯" },
    { t: "大震信息", d: "重要地震事件与相关研究资料", u: "/major-earthquakes/", k: "大震 地震 事件" },
    { t: "地震目录", d: "地震事件浏览、条件筛选与数据导出（界面原型）", u: "/catalog.html", k: "目录 事件 筛选 导出 数据" },
    { t: "Terra 科研工作台", d: "波形分析、文献研究与科研写作工具", u: "/terra.html", k: "terra 工作台 波形 文献 工具" },
    { t: "成都理工大学地震台", d: "台站观测、实时波形与台站介绍", u: "/#station", k: "地震台 台站 观测 波形 实时" },
    { t: "研究方向", d: "区域地震活动、深部结构成像、波形处理、科研智能方法", u: "/#research", k: "研究方向 地震活动 深部结构 成像" },
    { t: "研究团队", d: "中心研究团队成员与个人主页入口", u: "/team/", k: "团队 成员 教师 研究人员" },
    { t: "联系与交流", d: "联系方式与交流合作", u: "/#contact", k: "联系 地址 交流 合作 电话" }
  ];
const searchInput = document.querySelector('[data-search-input]');
  const searchResults = document.querySelector('[data-search-results]');
  const searchForm = document.querySelector('[data-search-form]');

  function searchRender(query) {
    if (!searchInput || !searchResults) return;
    if (!query) { searchResults.hidden = true; searchResults.innerHTML = ""; return; }
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = SEARCH_INDEX
      .map(item => {
        const hay = (item.t + " " + item.d + " " + item.k).toLowerCase();
        const all = tokens.every(token => hay.includes(token));
        const titleHit = tokens.every(token => item.t.toLowerCase().includes(token));
        return all ? { item, score: titleHit ? 2 : 1 } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
    if (!hits.length) {
      searchResults.innerHTML = '<p class="site-search-empty">没有找到相关内容，换个关键词试试。</p>';
    } else {
      searchResults.innerHTML = hits.map(({ item }) =>
        '<a role="option" href="' + item.u + '"><strong>' + item.t + '</strong><span>' + item.d + '</span></a>'
      ).join("");
    }
    searchResults.hidden = false;
  }
  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => searchRender(searchInput.value.trim()));
    searchInput.addEventListener('focus', () => { if (searchInput.value.trim()) searchRender(searchInput.value.trim()); });
    searchForm?.addEventListener('submit', event => {
      event.preventDefault();
      const first = searchResults.querySelector('a');
      if (first) window.location.href = first.href;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') { searchResults.hidden = true; searchInput.blur(); }
    });
    document.addEventListener('click', event => {
      if (searchResults.hidden) return;
      if (searchResults.contains(event.target) || searchInput.contains(event.target)) return;
      searchResults.hidden = true;
    });
  }
})();
