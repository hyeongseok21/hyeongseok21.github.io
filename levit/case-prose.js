function revealCaseFragment() {
  const fragment = location.hash.slice(1);
  let id;
  try {
    id = decodeURIComponent(fragment);
  } catch {
    return;
  }

  // Older project links used a query string to select a tab.
  if (!id && document.querySelector('.case-chapter-nav')) {
    id = new URLSearchParams(location.search).get('note');
  }
  if (!id) return;

  const target = document.getElementById(id);
  if (!target) return;

  let moved = !fragment;
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement && !parent.open) {
      parent.open = true;
      moved = true;
    }
  }

  if (moved) requestAnimationFrame(() => target.scrollIntoView());
}

window.addEventListener('hashchange', revealCaseFragment);
revealCaseFragment();
