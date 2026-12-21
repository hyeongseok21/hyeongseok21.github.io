(() => {
  function initializeTabs(tabList) {
    const tabs = [...tabList.querySelectorAll("a")];
    const panels = tabs.map(tab => document.querySelector(tab.hash));

    function selectTab(index) {
      tabs.forEach((tab, position) => {
        const selected = position === index;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[position].hidden = !selected;
      });
    }

    tabList.setAttribute("role", "tablist");
    tabs.forEach((tab, index) => {
      const panel = panels[index];
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", panel.id);
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.tabIndex = 0;

      tab.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        selectTab(index);
        if (location.hash !== tab.hash) history.pushState(null, "", tab.hash);
      });
    });

    tabList.addEventListener("keydown", event => {
      const current = tabs.indexOf(event.target);
      if (current < 0) return;

      let next;
      switch (event.key) {
        case "ArrowLeft":
          next = (current + tabs.length - 1) % tabs.length;
          break;
        case "ArrowRight":
          next = (current + 1) % tabs.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = tabs.length - 1;
          break;
        case " ":
          event.preventDefault();
          event.target.click();
          return;
        default:
          return;
      }

      event.preventDefault();
      selectTab(next);
      history.replaceState(null, "", tabs[next].hash);
      tabs[next].focus();
    });

    selectTab(0);
    return {
      followTarget(target) {
        const index = target ? panels.findIndex(panel => panel.contains(target)) : -1;
        if (index >= 0) selectTab(index);
        else if (tabList.classList.contains("crm-case-tabs")) selectTab(0);
      }
    };
  }

  const tabGroups = [...document.querySelectorAll("[data-crm-tabs]")].map(initializeTabs);

  function followFragment() {
    const target = document.getElementById(location.hash.slice(1));
    const wasHidden = Boolean(target?.closest("[hidden]"));
    tabGroups.forEach(group => group.followTarget(target));
    if (wasHidden) requestAnimationFrame(() => target.scrollIntoView());
  }

  followFragment();
  window.addEventListener("hashchange", followFragment);
  window.addEventListener("popstate", followFragment);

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
