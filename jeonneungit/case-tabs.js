(() => {
  const list = document.querySelector('.case-tabs');
  const backToTabs = document.querySelector('.reading-top');
  const tabs = [...list.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  list.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].tabIndex = 0;
  });

  // Use the same section targets for the desktop outline and compact jump links.
  const outlines = panels.map(panel => {
    const nav = document.createElement('nav');
    nav.className = 'case-outline';
    nav.setAttribute('aria-label', '현재 탭 목차');
    const items = document.createElement('ol');
    nav.append(items);
    const sections = [...panel.querySelectorAll(':scope > section[data-short]')];
    const links = sections.map(section => {
      const link = document.createElement('a');
      link.href = '#' + section.id;
      const title = section.querySelector('h2').innerText.trim();
      link.setAttribute('aria-label', section.dataset.short + ' · ' + title);
      link.textContent = section.dataset.short;
      const item = document.createElement('li');
      item.append(link);
      items.append(item);
      return link;
    });
    panel.prepend(nav);
    return { sections, links };
  });

  let activePanel = 0;
  let currentLink;
  function markSection() {
    const { sections, links } = outlines[activePanel];
    // Keep the last heading active even if it cannot reach the top of a tall viewport.
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const index = atEnd ? sections.length - 1 : sections.findLastIndex(
      section => section.getBoundingClientRect().top <= 152
    );
    const next = links[Math.max(0, index)];
    if (next === currentLink) return;
    currentLink?.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'location');
    currentLink = next;
  }

  function select(index) {
    // Keep the active panel in the URL even when returning from a deep link.
    backToTabs.hash = tabs[index].hash;
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[i].hidden = !active;
    });
    activePanel = index;
    markSection();
    if (tabs.includes(document.activeElement)) tabs[index].focus({preventScroll: true});
  }

  function restore() {
    const id = location.hash.slice(1) || new URLSearchParams(location.search).get('note');
    const target = id && document.getElementById(id);
    const index = target ? panels.findIndex(panel => panel.contains(target)) : -1;
    if (index === -1) {
      if (!id || !list.querySelector('[aria-selected=true]')) select(0);
      return;
    }
    const reveal = panels[index].hidden || !location.hash;
    select(index);
    if (target === panels[index]) list.scrollIntoView();
    else if (reveal) target.scrollIntoView();
  }

  function navigate(index, returnToTabs) {
    const tab = tabs[index];
    if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
    select(index);
    tab.focus({preventScroll: true});
    if (returnToTabs) list.scrollIntoView();
  }

  document.querySelectorAll('.case-tabs a, .case-continue, .reading-top').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(tabs.findIndex(tab => tab.hash === link.hash), !list.contains(link));
    });
  });
  list.addEventListener('keydown', event => {
    const i = tabs.indexOf(event.target);
    const keys = {ArrowRight: (i+1)%tabs.length, ArrowLeft: (i+tabs.length-1)%tabs.length,
      Home: 0, End: tabs.length-1, ' ': i};
    if (i < 0 || !Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    navigate(keys[event.key], false);
  });
  window.addEventListener('hashchange', restore);
  window.addEventListener('scroll', markSection, {passive: true});
  window.addEventListener('resize', markSection);
  restore();
})();
