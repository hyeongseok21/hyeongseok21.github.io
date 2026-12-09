const caseTabList = document.querySelector('[data-case-tabs]');
const caseTabs = [...(caseTabList?.querySelectorAll('a[href^="#"]') || [])];
const casePanels = caseTabs.map(tab => document.getElementById(tab.hash.slice(1)));
const hasCaseTabs = caseTabs.length > 0 && casePanels.every(Boolean);

function selectCaseTab(index) {
  caseTabs.forEach((tab, position) => {
    const selected = position === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    casePanels[position].hidden = !selected;
  });
}

function revealCaseFragment() {
  const fragment = location.hash.slice(1);
  let id;
  try {
    id = decodeURIComponent(fragment);
  } catch {
    return;
  }

  if (!id && document.querySelector('.case-chapter-nav')) {
    id = new URLSearchParams(location.search).get('note');
  }
  const target = id && document.getElementById(id);
  let moved = !fragment;
  if (hasCaseTabs) {
    const index = target ? casePanels.findIndex((panel, i) => panel.contains(target) || caseTabs[i] === target) : -1;
    moved ||= index >= 0 && casePanels[index].hidden;
    selectCaseTab(Math.max(0, index));
  }
  if (!target) return;

  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement && !parent.open) {
      parent.open = true;
      moved = true;
    }
  }

  if (moved) requestAnimationFrame(() => target.scrollIntoView());
}

if (hasCaseTabs) {
  caseTabList.setAttribute('role', 'tablist');
  caseTabs.forEach((tab, index) => {
    const panel = casePanels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;

    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectCaseTab(index);
      if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
    });
  });

  caseTabList.addEventListener('keydown', event => {
    const index = caseTabs.indexOf(event.target);
    if (index < 0) return;
    const last = caseTabs.length - 1;
    const keys = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    if (event.key === ' ') {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = keys[event.key];
    selectCaseTab(next);
    history.replaceState(null, '', caseTabs[next].hash);
    caseTabs[next].focus();
  });
}

window.addEventListener('hashchange', revealCaseFragment);
revealCaseFragment();
