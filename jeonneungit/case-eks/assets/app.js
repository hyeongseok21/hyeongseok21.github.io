(() => {
  const progress = document.querySelector('#reading-progress');
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
  };
  updateProgress();
  window.addEventListener('scroll', updateProgress, { passive: true });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveals = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('visible'));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    reveals.forEach((el) => observer.observe(el));
  }

  const sections = [...document.querySelectorAll('.article-section[id]')];
  const links = [...document.querySelectorAll('.article-rail a, .local-nav a')];
  if (sections.length && 'IntersectionObserver' in window) {
    const setActive = (id) => links.forEach((link) => {
      const active = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    const sectionObserver = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-25% 0px -60% 0px', threshold: [0, .2, .6] });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  document.querySelectorAll('.code-block').forEach((block) => {
    const pre = block.querySelector('pre');
    const source = block.querySelector('.source-line');
    if (!pre || !source) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = 'COPY';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.innerText);
        button.textContent = 'COPIED';
        window.setTimeout(() => { button.textContent = 'COPY'; }, 1400);
      } catch {
        button.textContent = 'SELECT CODE';
      }
    });
    source.appendChild(button);
  });

  const filterButtons = [...document.querySelectorAll('[data-capability-filter]')];
  const capabilityCards = [...document.querySelectorAll('[data-capabilities]')];
  const capabilityStatus = document.querySelector('#capability-lens-status');
  if (filterButtons.length && capabilityCards.length) {
    const labels = {
      all: '전체 사례를 보고 있습니다.',
      realtime: '실시간 시스템 관련 사례를 강조했습니다.',
      async: '비동기 프로세싱 관련 사례를 강조했습니다.',
      distributed: '분산 시스템 관련 사례를 강조했습니다.',
      data: '데이터 시스템 관련 사례를 강조했습니다.',
      api: 'API Design 관련 사례를 강조했습니다.',
    };
    const applyCapability = (filter) => {
      filterButtons.forEach((button) => {
        const active = button.dataset.capabilityFilter === filter;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      capabilityCards.forEach((card) => {
        const capabilities = (card.dataset.capabilities || '').split(' ');
        card.classList.toggle('is-dimmed', filter !== 'all' && !capabilities.includes(filter));
        card.classList.toggle('is-matched', filter !== 'all' && capabilities.includes(filter));
      });
      if (capabilityStatus) capabilityStatus.textContent = labels[filter] || labels.all;
    };
    filterButtons.forEach((button) => button.addEventListener('click', () => {
      applyCapability(button.dataset.capabilityFilter || 'all');
    }));
  }
})();
