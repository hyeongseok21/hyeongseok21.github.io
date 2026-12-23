const agreementFlow = document.querySelector('[data-agreement-flow]');

if (agreementFlow) {
  const scenarios = {
    normal: {
      view: 'live',
      steps: [
        ['api', '상담사 API가 페이지별로 서명 입력과 예정된 S3 키를 준비합니다.'],
        ['event', 'Lambda가 Event를 접수해 202를 반환합니다. 렌더링은 별도로 진행됩니다.'],
        ['mysql', '상담사 API는 접수를 확인한 뒤 MySQL에 동의 응답과 결과 키를 저장하고 응답합니다.'],
        ['s3', 'Lambda가 S3 원본을 읽어 서명을 합성하고 JPEG 결과를 S3에 저장합니다.', 'event'],
      ],
    },
    recovery: {
      view: 'live',
      steps: [
        ['api', '상담사 API가 페이지별로 서명 입력과 예정된 S3 키를 준비합니다.'],
        ['event', 'Lambda가 Event를 접수해 202를 반환합니다. 렌더링은 별도로 진행됩니다.'],
        ['mysql', '상담사 API는 접수를 확인한 뒤 MySQL에 동의 응답과 결과 키를 저장하고 응답합니다.'],
        ['retry', '첫 렌더링 호출이 오류로 끝납니다. Lambda가 첫 번째 자동 재시도를 예약합니다.', 'event'],
        ['event', '첫 번째 자동 재시도도 실패합니다. Lambda가 렌더링을 한 번 더 호출합니다.'],
        ['retry', '두 번째 자동 재시도도 실패해 함수 오류의 재시도 한도가 소진됩니다.'],
        ['callback', '자동 재시도도 실패하면 최종 실패 콜백이 해당 페이지의 서명 입력을 받습니다.'],
        ['redis', '서명 이미지 입력을 직렬화해 Redis에 임시로 보관합니다.'],
        ['sync', '복구 경로가 Redis 입력을 읽어 복원하고, 동기 Lambda 호출로 S3 저장까지 기다립니다.'],
        ['cleanup', 'S3 저장에 성공하면 Redis 입력을 삭제합니다. 재처리도 실패하면 입력을 남깁니다.'],
      ],
    },
    reconcile: {
      view: 'future',
      steps: [
        ['job', 'MySQL 트랜잭션에 페이지 작업과 outbox 이벤트를 함께 저장합니다.'],
        ['worker', '워커가 실행 세대를 확보하고 작업을 RUNNING으로 바꿉니다.'],
        ['futureS3', 'S3에는 결과를 저장했지만, 워커가 완료 상태를 쓰기 전에 종료됩니다.'],
        ['reconcile', '실행권의 유효 시간이 지나면 점검 워커가 현재 세대의 S3 키를 확인합니다.'],
        ['ready', '파일이 있으므로 현재 실행 세대가 일치할 때 READY로 수렴시킵니다.'],
      ],
    },
    deadLetter: {
      view: 'future',
      steps: [
        ['job', '접수할 때 페이지 작업에 완료 기한을 기록하고 outbox로 발행합니다.'],
        ['worker', '렌더링 워커가 일시적 오류를 만납니다. 남은 시도 횟수와 시간을 확인합니다.'],
        ['retryWait', '기한 안에 여유가 있으면 RETRY_WAIT로 전이하고 정해진 간격으로 다시 실행합니다.'],
        ['reconcile', '재시도 기한이 지났습니다. 점검 워커가 현재 세대의 S3 키에 저장된 결과가 없는지 확인합니다.'],
        ['dlq', '기한이나 재시도 한도를 소진하면 FAILED로 기록하고 DLQ에 작업 ID를 보냅니다. 복구 불가 오류도 같은 경로로 격리합니다.'],
      ],
    },
  };

  const controls = agreementFlow.querySelector('[data-flow-controls]');
  const choices = [...controls.querySelectorAll('[data-flow-scenario]')];
  const play = controls.querySelector('[data-flow-play]');
  const previous = controls.querySelector('[data-flow-prev]');
  const next = controls.querySelector('[data-flow-next]');
  const progress = controls.querySelector('[data-flow-progress]');
  const counter = controls.querySelector('[data-flow-counter]');
  const stage = controls.querySelector('[data-flow-stage]');
  const description = controls.querySelector('[data-flow-description]');
  const token = agreementFlow.querySelector('[data-flow-token]');
  const header = document.querySelector('.site-header');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const views = [...agreementFlow.querySelectorAll('[data-flow-view]')];
  const nodes = new Map([...agreementFlow.querySelectorAll('[data-flow-node]')]
    .map((node) => [node.dataset.flowNode, node]));

  let scenario;
  let index = 0;
  let activeNode;
  let timer;
  let transfer;

  function moveToken(from, to) {
    if (!from || from === to || reducedMotion.matches) return;

    const bounds = agreementFlow.getBoundingClientRect();
    const position = (node) => {
      const rect = node.getBoundingClientRect();
      const x = rect.left + rect.width / 2 - bounds.left;
      const y = rect.top + rect.height / 2 - bounds.top;
      return `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    };
    const start = position(from);
    const end = position(to);
    transfer = token.animate([
      { opacity: 0, transform: start },
      { opacity: 1, transform: start, offset: .12 },
      { opacity: 1, transform: end, offset: .85 },
      { opacity: 0, transform: end },
    ], { duration: 620, easing: 'ease-in-out' });
  }

  function keepStageVisible(from, to) {
    const top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
    const bottom = window.innerHeight;
    const previousBounds = from.getBoundingClientRect();
    const playerBounds = controls.getBoundingClientRect();
    const wasVisible = (bounds) => bounds.bottom > top && bounds.top < bottom;
    if (!wasVisible(previousBounds) && !wasVisible(playerBounds)) return;

    const currentBounds = to.getBoundingClientRect();
    const offset = currentBounds.bottom > bottom - 14
      ? currentBounds.bottom - bottom + 14
      : Math.min(0, currentBounds.top - top - 14);
    if (offset) {
      window.scrollBy({ top: offset, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
  }

  function render({ animate = false } = {}) {
    const [node, detail, origin] = scenario.steps[index];
    const current = nodes.get(node);
    const visited = new Set(scenario.steps.slice(0, index).map(([name]) => name));

    transfer?.cancel();
    if (animate) moveToken(origin ? nodes.get(origin) : activeNode, current);
    const prior = activeNode;
    activeNode?.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'step');
    activeNode = current;
    for (const [name, element] of nodes) {
      element.toggleAttribute('data-flow-visited', visited.has(name));
    }

    progress.max = scenario.steps.length;
    progress.value = index + 1;
    counter.textContent = `${progress.value} / ${progress.max}`;
    stage.textContent = current.querySelector('strong').textContent;
    description.textContent = detail;
    previous.disabled = index === 0;
    next.disabled = index === scenario.steps.length - 1;
    play.textContent = timer ? '일시정지' : next.disabled ? '다시 재생' : '재생';
    if (animate && prior) keepStageVisible(prior, current);
  }

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
  }

  function changeScenario(choice) {
    stop();
    scenario = scenarios[choice.dataset.flowScenario];
    index = 0;
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(button === choice));
    }
    for (const view of views) {
      view.hidden = view.dataset.flowView !== scenario.view;
    }
    render();
  }

  function advance() {
    index += 1;
    if (index === scenario.steps.length - 1) stop();
    render({ animate: true });
  }

  for (const choice of choices) {
    choice.addEventListener('click', () => changeScenario(choice));
  }
  previous.addEventListener('click', () => {
    stop();
    index -= 1;
    render();
  });
  next.addEventListener('click', () => {
    stop();
    advance();
  });
  play.addEventListener('click', () => {
    if (timer) {
      stop();
    } else {
      if (next.disabled) index = 0;
      timer = window.setInterval(advance, 2550);
    }
    render();
  });

  const panel = agreementFlow.closest('.case-panel');
  if (panel) {
    new MutationObserver(() => {
      if (panel.hidden && timer) {
        stop();
        render();
      }
    }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  }

  changeScenario(controls.querySelector('[aria-pressed="true"]'));
  controls.hidden = false;
}
