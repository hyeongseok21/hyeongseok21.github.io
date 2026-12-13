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
    note.textContent = '전체 Pod의 메시지 수신 합계는 ' + format(messages * pods) +
      '건으로 같습니다. 미읽음 계산 ' + format(messages * (pods - local)) + '회를 건너뜁니다.';
  }
  model.addEventListener('change', recalculate);
  recalculate();
  model.hidden = false;
})();
