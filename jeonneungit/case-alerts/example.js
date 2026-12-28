(() => {
  const model = document.querySelector('.alert-example');
  if (!model) return;
  const controls = [...model.querySelectorAll('select')];
  const [before, after] = model.querySelectorAll('output');
  const bar = model.querySelector('.example-result div:nth-child(2) b');
  const note = model.querySelector('.example-result small');
  const format = value => value.toLocaleString('ko-KR');
  function recalculate() {
    const [messages, pods, local] = controls.map(control => Number(control.value));
    before.value = format(messages * pods) + '회';
    after.value = format(messages * local) + '회';
    bar.style.width = 100 * local / pods + '%';
    const skipped = format(messages * (pods - local));
    note.textContent = local === pods
      ? '모든 구독 Pod에 수신자가 있어 계산 횟수가 같습니다.'
      : '신호 수신 ' + format(messages * pods) + '건 중 ' + skipped + '건은 미읽음 수 계산을 건너뜁니다.';
  }
  model.addEventListener('change', recalculate);
  recalculate();
  model.hidden = false;
})();

(() => {
  // Preserve the original dashboard links for modified clicks and non-dialog browsers.
  const dialog = document.querySelector('.alert-original');
  if (!dialog?.showModal) return;
  const view = dialog.querySelector('.alert-view');
  const image = view.querySelector('img');
  const zoom = dialog.querySelector('.alert-zoom');
  function setScale(enabled) {
    view.classList.toggle('is-zoomed', enabled);
    zoom.textContent = enabled ? '전체 보기' : (dialog.classList.contains('is-archive') ? '확대' : '실제 크기');
    view.scrollTop = 0;
    view.scrollLeft = enabled && !dialog.classList.contains('is-archive') ? view.scrollWidth - view.clientWidth : 0;
  }
  document.querySelectorAll('.alert-snapshot, .archive-open').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const title = link.closest('figure').querySelector('figcaption').textContent;
      dialog.querySelector('strong').textContent = title;
      const source = link.querySelector('img');
      const archive = link.matches('.archive-open');
      dialog.classList.toggle('is-archive', archive);
      if (archive) dialog.style.setProperty('--archive-width', source.naturalWidth + 'px');
      image.src = source.src;
      image.alt = archive ? source.alt : title + ' · 발행과 수신 결과 전체 대시보드';
      dialog.showModal();
      setScale(false);
    });
  });
  zoom.addEventListener('click', () => setScale(!view.classList.contains('is-zoomed')));
  dialog.querySelector('.alert-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
