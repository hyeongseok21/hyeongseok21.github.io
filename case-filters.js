(() => {
  const buttons = [...document.querySelectorAll('[data-capability-filter]')];
  const status = document.querySelector('[data-capability-status]');
  const selectedCapabilities = new Set();
  const cards = [...document.querySelectorAll('[data-capabilities]')].map((card) => {
    const cardLinks = card.matches('a[href]') ? [card] : [...card.querySelectorAll('a[href]')];
    return {
      card,
      capabilities: card.dataset.capabilities.split(/\s+/),
      links: cardLinks.map((link) => ({ link, href: link.getAttribute('href') })),
    };
  });
  if (buttons.length === 0 || cards.length === 0) return;

  function renderFilters() {
    const showAll = selectedCapabilities.size === 0;
    buttons.forEach((button) => {
      const key = button.dataset.capabilityFilter;
      const active = key === 'all' ? showAll : selectedCapabilities.has(key);
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    let matchCount = 0;
    cards.forEach(({ card, capabilities, links }) => {
      const matches = showAll || capabilities.some((capability) => selectedCapabilities.has(capability));
      card.classList.toggle('is-matched', !showAll && matches);
      card.classList.toggle('is-dimmed', !matches);
      if (matches) matchCount += 1;

      links.forEach(({ link, href }) => {
        if (matches) {
          link.setAttribute('href', href);
          link.removeAttribute('role');
          link.removeAttribute('aria-disabled');
          link.removeAttribute('tabindex');
        } else {
          link.removeAttribute('href');
          link.setAttribute('role', 'link');
          link.setAttribute('aria-disabled', 'true');
          link.setAttribute('tabindex', '-1');
        }
      });
    });

    if (status) status.textContent = showAll ? `전체 사례 ${cards.length}개` : `강조 사례 ${matchCount}개`;
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.capabilityFilter;
      if (key === 'all') {
        selectedCapabilities.clear();
      } else if (selectedCapabilities.has(key)) {
        selectedCapabilities.delete(key);
      } else {
        selectedCapabilities.add(key);
      }
      renderFilters();
    });
  });

  document.querySelectorAll('[data-capability-reset]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.hash.slice(1));
      const group = target?.closest('[data-capability-group]');
      const groupHasMatches = group?.querySelector('[data-capabilities]:not(.is-dimmed)');
      if (target?.closest('.is-dimmed') || (group && !groupHasMatches)) {
        selectedCapabilities.clear();
        renderFilters();
      }
    });
  });

  renderFilters();
  document.querySelector('[data-capability-controls]')?.removeAttribute('hidden');
})();
