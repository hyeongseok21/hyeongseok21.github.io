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

  function select(index) {
    // Keep the active panel in the URL even when returning from a deep link.
    backToTabs.hash = tabs[index].hash;
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[i].hidden = !active;
    });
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
    const evidence = target.closest('details');
    const reveal = panels[index].hidden || !location.hash || (evidence && !evidence.open);
    if (evidence) evidence.open = true;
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
  restore();

  // Print the evidence in both panels, then restore the reader's choices.
  const folded = new Set();
  window.addEventListener('beforeprint', () => {
    for (const detail of document.querySelectorAll('.case-panel details:not([open])')) {
      folded.add(detail);
      detail.open = true;
    }
  });
  window.addEventListener('afterprint', () => {
    for (const detail of folded) detail.open = false;
    folded.clear();
  });
})();
