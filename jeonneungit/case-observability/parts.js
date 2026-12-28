(() => {
  // Old bookmarks span four articles. Resolve them before the shared tabs initialize.
  const redirects = new Map([
    ['log-forward', 'logging'],
    ['ingressloki와-기존-cloudwatch-조사-경로를-비교했다', 'loki-check'],
    ['사이드카-분리와-라우트-정규화를-비교했다', 'performance'],
    ['원본-url-라벨과-스크레이프의-영향을-확인했다', 'scrape'],
    ['다시-분산형으로-전환할-조건을-정했다', 'limits'],
    ['일반-경고와-단건-긴급-알림을-검증했다', 'alerts-policy']
  ]);
  function restoreBookmark() {
    const fragment = location.hash.slice(1);
    let name;
    try {
      name = fragment ? decodeURIComponent(fragment) : new URLSearchParams(location.search).get('note');
    } catch { return; }
    const id = redirects.get(name) || name;
    if (!id || !document.getElementById(id)) return;
    if (id !== fragment) {
      history.replaceState(null, '', '#' + id);
      requestAnimationFrame(() => document.getElementById(id).scrollIntoView());
    }
  }
  restoreBookmark();
  window.addEventListener('hashchange', restoreBookmark);
  const buttons = [...document.querySelectorAll('.label-buttons button')];
  function showExample(selected) {
    for (const button of buttons) {
      const active = button === selected;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
      button.setAttribute('aria-pressed', String(active));
    }
  }
  buttons.forEach(button => button.addEventListener('click', () => showExample(button)));
  showExample(buttons.find(b => '#' + b.getAttribute('aria-controls') === location.hash) || buttons[0]);
})();

(() => {
  const diagram = document.querySelector('#write-test');
  const controls = diagram.querySelectorAll('button[data-mode]');
  const display = mode => {
    const stopped = mode === 'stopped';
    diagram.dataset.state = mode;
    controls.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    diagram.querySelectorAll('.write b').forEach(b => b.textContent = stopped ? '쓰기 중단' : '쓰기 가능');
    diagram.querySelector('.joined-read b').textContent = stopped ? '조회 중단' : '조회 가능';
    diagram.querySelector('.map-result').textContent = stopped
      ? '기존 데이터 조회는 분산형에서만 가능했습니다.'
      : '두 구성 모두 메트릭과 트레이스를 쓰고 읽을 수 있었습니다.';
  };
  controls.forEach(button => button.addEventListener('click', () => display(button.dataset.mode)));
})();
