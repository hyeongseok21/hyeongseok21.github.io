(() => {
  // The shared case tabs select the panel. Also reveal nested evidence for old links.
  function showEvidence() {
    const id = location.hash.slice(1) || new URLSearchParams(location.search).get("note");
    const target = id && document.getElementById(id);
    if (!target) return;
    let moved = !location.hash;
    for (let el = target; el; el = el.parentElement) {
      if (el instanceof HTMLDetailsElement && !el.open) {
        el.open = true;
        moved = true;
      }
    }
    const view = target.closest("#crm-first-review, #crm-repeat-demo");
    if (view?.hidden) {
      document.querySelector('[data-review-view][aria-controls="' + view.id + '"]').click();
      moved = true;
    }
    if (moved) requestAnimationFrame(() => target.scrollIntoView());
  }

  window.addEventListener("hashchange", showEvidence);
  showEvidence();

  const example = document.getElementById("crm-gate-example");
  const form = document.getElementById("crm-gate-form");
  const choice = document.getElementById("crm-gate-choice");
  const confirmation = document.getElementById("crm-gate-confirm");
  const checkbox = confirmation.querySelector("input");
  const confirmationText = confirmation.querySelector("span");
  const submit = form.querySelector("button");
  const preview = document.getElementById("crm-gate-preview");
  const status = document.getElementById("crm-gate-status");
  const output = document.getElementById("crm-gate-output");
  const reset = document.getElementById("crm-gate-reset");

  function showStatus(stage, detail) {
    status.querySelector("strong").textContent = stage;
    status.querySelector("span").textContent = detail;
  }

  choice.addEventListener("change", () => {
    confirmation.hidden = !choice.value;
    checkbox.checked = false;
    confirmationText.textContent = choice.value === "discard"
      ? "적재 결과에서 특이사항을 제외합니다."
      : "입력일자와 원문을 하나의 메모로 보존합니다.";
    submit.disabled = true;
  });

  checkbox.addEventListener("change", () => {
    submit.disabled = !checkbox.checked;
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!choice.value || !checkbox.checked) return;
    form.hidden = true;
    preview.disabled = false;
    reset.hidden = false;
    showStatus("미리보기 · 준비 완료", "처리 3 / 3 · 미결정 0개");
    preview.focus();
  });

  preview.addEventListener("click", () => {
    showStatus("Validation · 준비", "확정된 컬럼 결정으로 미리보기를 생성했습니다.");
    output.textContent = choice.value === "memo"
      ? "미리보기 · 메모 = YYYYMMDD / [원문 5줄]"
      : "미리보기 · 작업자 승인에 따라 특이사항을 제외했습니다.";
    output.hidden = false;
    preview.disabled = true;
    reset.focus();
  });

  reset.addEventListener("click", () => {
    form.reset();
    form.hidden = false;
    confirmation.hidden = true;
    submit.disabled = true;
    preview.disabled = true;
    output.hidden = true;
    reset.hidden = true;
    showStatus("보존 단계 · 차단", "처리 2 / 3 · 미결정 1개 · 특이사항");
    choice.focus();
  });

  example.hidden = false;
})();
