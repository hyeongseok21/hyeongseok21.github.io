const progress = document.querySelector('#reading-progress');

function updateReadingProgress() {
  if (!progress) return;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const value = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progress.style.width = `${Math.min(100, Math.max(0, value))}%`;
}

window.addEventListener('scroll', updateReadingProgress, { passive: true });
window.addEventListener('resize', updateReadingProgress);
updateReadingProgress();

const capabilityButtons = Array.from(document.querySelectorAll('[data-capability-filter]'));
const experienceGroups = Array.from(document.querySelectorAll('#experience .experience-group'));
const filterableCases = Array.from(document.querySelectorAll('#experience [data-capabilities]'));
const capabilityResult = document.querySelector('#capability-filter-result');

function activateCapabilityFilter(key, label) {
  capabilityButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.capabilityFilter === key));
  });

  let matchCount = 0;
  filterableCases.forEach((item) => {
    const capabilities = (item.dataset.capabilities || '').split(/\s+/);
    const matches = key === 'all' || capabilities.includes(key);
    item.hidden = !matches;
    if (matches) matchCount += 1;
  });

  experienceGroups.forEach((group) => {
    const hasSelected = Boolean(group.querySelector('.work-entry[data-capabilities]:not([hidden])'));
    const coreCases = group.querySelector('.compact-case-index');
    const hasCore = Boolean(coreCases.querySelector('[data-capabilities]:not([hidden])'));
    group.querySelector('.work-tier:not(.core-tier)').hidden = !hasSelected;
    group.querySelector('.core-tier').hidden = !hasCore;
    coreCases.hidden = !hasCore;
    group.hidden = !hasSelected && !hasCore;
  });

  if (capabilityResult) {
    capabilityResult.textContent = key === 'all'
      ? `전체 ${filterableCases.length}개 사례를 표시합니다.`
      : `${label} 관련 사례 ${matchCount}개를 표시합니다.`;
  }
}

capabilityButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activateCapabilityFilter(button.dataset.capabilityFilter, button.textContent.trim());
  });
});

if (capabilityButtons.length > 0 && filterableCases.length > 0) {
  activateCapabilityFilter('all', '전체');
}

const noteButtons = document.querySelectorAll('[data-note-target]');
const noteDialogs = document.querySelectorAll('.technical-drawer');
let noteTrigger = null;

function noteKey(dialog) {
  return dialog?.id?.replace('note-', '') || '';
}

function syncNoteQuery(key) {
  const url = new URL(window.location.href);
  if (key) url.searchParams.set('note', key);
  else url.searchParams.delete('note');
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

function openNote(dialog, trigger = null, updateUrl = true) {
  if (!dialog) return;
  noteTrigger = trigger || document.activeElement;
  document.body.classList.add('drawer-open');
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  if (updateUrl) syncNoteQuery(noteKey(dialog));
}

noteButtons.forEach((button) => {
  button.addEventListener('click', () => {
    openNote(document.getElementById(button.dataset.noteTarget), button);
  });
});

noteDialogs.forEach((dialog) => {
  dialog.addEventListener('close', () => {
    document.body.classList.remove('drawer-open');
    syncNoteQuery('');
    if (noteTrigger instanceof HTMLElement) noteTrigger.focus({ preventScroll: true });
  });

  dialog.addEventListener('click', (event) => {
    const panel = dialog.querySelector('.drawer-shell');
    if (panel && !panel.contains(event.target)) dialog.close();
  });
});

const requestedNote = new URLSearchParams(window.location.search).get('note');
if (requestedNote) {
  requestAnimationFrame(() => openNote(document.getElementById(`note-${requestedNote}`), null, false));
}
