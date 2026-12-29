(() => {
  const select = selector => document.querySelector(selector);
  const input = select('#api11');
  const width = (selector, used, limit) => {
    select(selector).style.width = (100 * used / limit) + '%';
  };
  function draw() {
    const general = input.valueAsNumber;
    const active = Math.min(15, 40 - general);
    const waiting = 15 - active;
    select('#used11').textContent = general + '개';
    select('#total11').textContent = (general + active) + ' / 40';
    width('.sku11 i', active, 15);
    width('.pool11 i', general, 40);
    width('.pool11 i:last-child', active, 40);
    select('#ex11').textContent = waiting
      ? active ? '15건 중 ' + active + '건이 실행되고 ' + waiting + '건은 진입 슬롯을 쥔 채 작업 슬롯을 기다립니다.'
        : '15건 모두 진입 슬롯을 쥔 채 일반 API가 작업 슬롯을 반환하기를 기다립니다.'
      : '15건 모두 실행됩니다. 공유 작업 슬롯은 ' + (25 - general) + '개 남습니다.';
  }
  input.addEventListener('input', draw);
  draw();
})();
