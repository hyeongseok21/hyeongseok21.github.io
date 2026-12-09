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
