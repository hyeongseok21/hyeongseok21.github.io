// Standard fragment links remain usable without this script.
(() => {
  const nav = document.querySelector('.price-tabs');
  const header = document.querySelector('.site-header');
  const tabs = Array.from(nav.querySelectorAll('[data-view]'));
  const story = document.querySelector('#case-story');
  const parts = Array.from(story.querySelectorAll('[data-stage]'));
  const setHeight = () => nav.style.setProperty('--price-header', header.offsetHeight + 'px');
  setHeight();
  new ResizeObserver(setHeight).observe(header);

  function urlFor(view) {
    const url = new URL(location.href);
    url.hash = '';
    if (view === 'overview') url.searchParams.delete('stage');
    else url.searchParams.set('stage', view);
    return url;
  }

  function render(view) {
    const parent = view === 'method' ? 'policy' : null;
    const selected = tabs.find(link => link.dataset.view === (parent || view)) || tabs[0];
    const visibleStage = parent ? view : selected.dataset.view;
    for (const tab of tabs) {
      if (tab === selected) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    for (const part of parts) part.hidden = part.dataset.stage !== visibleStage;
    document.body.dataset.priceView = selected.dataset.view;
  }

  function sync() {
    const legacyLock = new URL(location.href).searchParams.get('stage') === 'locking';
    const target = document.getElementById(location.hash.slice(1) || (legacyLock ? 'shopport-api-execution' : ''));
    const stage = target?.closest('[data-stage]')?.dataset.stage;
    render(stage || new URL(location.href).searchParams.get('stage'));
    if (target && story.contains(target)) {
      const detail = target.closest('details');
      if (detail) detail.open = true;
      requestAnimationFrame(() => {
        if (stage === 'method') {
          const section = target.closest('[data-stage]');
          section.tabIndex = -1;
          section.focus({preventScroll:true});
        }
        target.scrollIntoView({behavior:'instant'});
      });
    }
  }

  for (const link of [...tabs, ...story.querySelectorAll('[data-open]')]) {
    const view = link.dataset.view || link.dataset.open;
    const target = document.getElementById(view);
    target.tabIndex = -1;
    link.href = urlFor(view);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.href !== link.href) history.pushState(null, '', link.href);
      render(view);
      if (link.dataset.open) target.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    });
  }

  nav.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const n = tabs.length;
    const next = {ArrowLeft:(index+n-1)%n,ArrowRight:(index+1)%n,Home:0,End:n-1,' ':index}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus({preventScroll:true});
    tabs[next].click();
  });
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  sync();
})();
