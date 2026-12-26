(() => {
  const root = document.getElementById("crm-review-example");
  const first = document.getElementById("crm-first-review");
  const repeat = document.getElementById("crm-repeat-demo");
  const modeButtons = [...root.querySelectorAll("[data-review-view]")];
  const scenario = repeat.querySelector("#crm-repeat-scenario");
  const status = repeat.querySelector("#crm-repeat-status");
  const stageItems = [...repeat.querySelectorAll("[data-repeat-stage]")];
  const previewButton = repeat.querySelector('[data-repeat-action="preview"]');
  const content = Object.fromEntries(
    [...repeat.querySelectorAll("[data-repeat-content]")].map((item) => [
      item.dataset.repeatContent,
      item,
    ]),
  );
  const stepNames = {
    upload: "승인 이력 불러오기",
    reference: "센터 메모 유형 확인",
    preservation: "메모 매핑 충돌 검사",
    preview: "미리보기",
  };
  const states = { current: "대기 중", blocked: "차단", done: "완료", waiting: "대기" };
  const next = repeat.querySelector('[data-repeat-action="next"]');
  const outcome = repeat.querySelector("[data-outcome]");
  const detail = repeat.querySelector("[data-detail]");

  function loadExample() {
    return {
      memoTypeFound: scenario.value !== "missing-type",
      presentingProblemSlot: scenario.value === "slot-conflict" ? "memo1" : "memo2",
      previewBuilt: false,
      validation: "pending",
    };
  }
  let run = loadExample();

  function setView(view) {
    const isRepeat = view === "repeat";
    first.hidden = isRepeat;
    repeat.hidden = !isRepeat;
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.reviewView === view));
    }
  }

  function openFromLink() {
    if (location.hash !== "#crm-repeat-demo") return;
    setView("repeat");
    requestAnimationFrame(() => repeat.scrollIntoView());
  }

  function getStage() {
    if (!run) return "upload";
    if (!run.memoTypeFound) return "reference";
    if (run.presentingProblemSlot === "memo1") return "preservation";
    if (!run.previewBuilt) return "preview";
    if (run.validation === "uploaded") return "result";
    return run.validation === "passed" ? "execute" : "validate";
  }

  function updateStageList(stage) {
    const currentIndex = stage === "result"
      ? stageItems.length
      : stageItems.findIndex((item) => item.dataset.repeatStage === stage);

    for (const [index, item] of stageItems.entries()) {
      let state = "waiting";
      if (index < currentIndex) state = "done";
      if (index === currentIndex) {
        state = stage === "reference" || stage === "preservation" ||
          run?.validation === "error" ? "blocked" : "current";
        item.setAttribute("aria-current", "step");
      } else {
        item.removeAttribute("aria-current");
      }
      item.dataset.status = state;
      item.querySelector(".state").textContent = stage === "preview" && index === currentIndex
        ? "준비 완료"
        : states[state];
    }
  }

  function render(announce) {
    const stage = getStage();
    updateStageList(stage);
    content.history.hidden = !run;
    content.actions.hidden = !run;
    content.reference.hidden = stage !== "reference";
    content.preservation.hidden = stage !== "preservation";
    content.ready.hidden = stage !== "preview";
    repeat.querySelector('[data-repeat-action="load"]').hidden = Boolean(run);
    content.result.hidden = !run?.previewBuilt;
    content.validation.hidden = !run?.previewBuilt || run.validation === "pending";
    previewButton.disabled = stage !== "preview";
    previewButton.hidden = Boolean(run?.previewBuilt);
    next.hidden = !run?.previewBuilt || stage === "result";
    if (run?.previewBuilt) {
      const messages = {
        pending: ["", "", "Validate 실행"],
        error: ["Excel 42행 · 생년월일 오류", "1992-13-04는 유효한 날짜가 아닙니다. 원본 대조 결과는 1992-12-04입니다.", "42행만 수정하고 재검증"],
        passed: ["재검증 통과", "42행의 생년월일을 1992-12-04로 고쳤습니다. 검증한 입력으로 적재할 수 있습니다.", "Upload 실행"],
        uploaded: ["고객 적재 완료 · 가상 예시", "검증한 133행을 대상 센터에 적재하는 과정입니다. 실제 데이터는 전송하지 않습니다.", ""],
      };
      const [heading, explanation, action] = messages[run.validation];
      outcome.textContent = heading;
      detail.textContent = explanation;
      next.textContent = action;
    }

    if (!announce) return;
    if (run?.previewBuilt) {
      const target = content.validation.hidden ? content.result : content.validation;
      target.querySelector("strong").focus();
      status.textContent = target.querySelector("strong").textContent;
      return;
    }
    const activeContent = stage === "preview" ? content.ready : content[stage];
    activeContent?.querySelector("[tabindex='-1']")?.focus();
    if (stage === "preview") {
      status.textContent = "승인 이력 확인 · 미리보기 준비 완료";
    } else if (stage === "upload") {
      status.textContent = "다시 시작 · 검토 상황 선택";
    } else {
      status.textContent = stepNames[stage] + " 단계에서 차단됐습니다.";
    }
  }

  for (const button of modeButtons) {
    button.addEventListener("click", () => setView(button.dataset.reviewView));
  }

  repeat.addEventListener("click", (event) => {
    const button = event.target.closest("[data-repeat-action]");
    if (!button || button.disabled) return;

    switch (button.dataset.repeatAction) {
      case "load":
        run = loadExample();
        break;
      case "next":
        if (getStage() === "validate") {
          run.validation = run.validation === "pending" ? "error" : "passed";
        } else if (getStage() === "execute") {
          run.validation = "uploaded";
        } else return;
        break;
      case "add-type":
        if (getStage() !== "reference") return;
        run.memoTypeFound = true;
        break;
      case "restore-slot":
        if (getStage() !== "preservation") return;
        run.presentingProblemSlot = "memo2";
        break;
      case "preview":
        if (getStage() !== "preview") return;
        run.previewBuilt = true;
        break;
      case "reset":
        run = undefined;
        scenario.focus();
        break;
      default:
        return;
    }
    render(true);
  });

  scenario.addEventListener("change", () => {
    if (!run) return;
    run = undefined;
    render(false);
    status.textContent = "파일을 다시 올리면 새 조건으로 검사합니다.";
  });

  render(false);
  openFromLink();
  window.addEventListener("hashchange", openFromLink);
})();
