// With JS off the links simply jump to the requested section in the full article.
(() => {
  const bar = document.querySelector('.price-tabs');
  const header = document.querySelector('.site-header');
  const choices = Array.from(bar.querySelectorAll('[data-view]'));
  const content = document.querySelector('#case-story');
  const parts = Array.from(content.querySelectorAll('[data-stage]'));
  const sections = parts.filter(node => node.matches('section'));
  const selected = () => new URL(location.href).searchParams.get('stage') || 'all';
  const setHeight = () => bar.style.setProperty('--price-header', header.offsetHeight + 'px');
  setHeight();
  new ResizeObserver(setHeight).observe(header);

  function render(view) {
    const active = choices.some(link => link.dataset.view === view) ? view : 'all';
    choices.forEach(link => {
      if (link.dataset.view === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    for (const part of parts) part.hidden = active !== 'all' && part.dataset.stage !== active;
    const first = sections.find(node => !node.hidden);
    for (const section of sections) section.classList.toggle('stage-first', section === first);
  }

  function sync() {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    const stage = target && target.closest('[data-stage]')?.dataset.stage;
    const view = selected();
    if (stage && view !== 'all' && stage !== view) {
      const url = new URL(location.href);
      url.searchParams.set('stage', stage);
      history.replaceState(history.state, '', url);
    }
    render(selected());
    if (target && target.closest('#case-story')) {
      requestAnimationFrame(() => target.scrollIntoView({behavior:'instant'}));
    }
  }
  choices.forEach((link, index) => {
    const url = new URL(location.href);
    url.hash = '';
    const view = link.dataset.view;
    if (view === 'all') url.searchParams.delete('stage');
    else url.searchParams.set('stage', view);
    link.href = url;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const inArticle = content.getBoundingClientRect().top <= header.offsetHeight + bar.offsetHeight + 1;
      if (location.href !== link.href) history.pushState(null, '', link.href);
      render(view);
      if (inArticle) content.scrollIntoView({behavior:'instant',block:'start'});
    });
    link.addEventListener('keydown', event => {
      const last = choices.length - 1;
      const next = {ArrowRight:index === last ? 0 : index+1, ArrowLeft:index ? index-1 : last, Home:0, End:last}[event.key];
      if (next === undefined && event.key !== ' ') return;
      event.preventDefault();
      const requested = choices[next ?? index];
      requested.focus({preventScroll:true});
      requested.click();
    });
  });
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  sync();
})();
