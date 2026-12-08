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
  let run;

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
    return run.previewBuilt ? "result" : "preview";
  }

  function updateStageList(stage) {
    const currentIndex = stage === "result"
      ? stageItems.length
      : stageItems.findIndex((item) => item.dataset.repeatStage === stage);

    for (const [index, item] of stageItems.entries()) {
      let state = "waiting";
      if (index < currentIndex) state = "done";
      if (index === currentIndex) {
        state = stage === "reference" || stage === "preservation" ? "blocked" : "current";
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
    content.result.hidden = stage !== "result";
    previewButton.disabled = stage !== "preview";
    previewButton.hidden = stage === "result";

    if (!announce) return;
    const activeContent = stage === "preview" ? content.ready : content[stage];
    activeContent?.querySelector("h4")?.focus();
    if (stage === "result") {
      status.textContent = "미리보기 완료. 비상연락망 25건과 주 호소문제 3건이 보존됐습니다.";
    } else if (stage === "preview") {
      status.textContent = "승인 이력을 확인했고 미리보기 준비가 됐습니다.";
    } else if (stage === "upload") {
      status.textContent = "다시 시작했습니다. 확인할 상황을 선택하세요.";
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
        run = {
          memoTypeFound: scenario.value !== "missing-type",
          presentingProblemSlot: scenario.value === "slot-conflict" ? "memo1" : "memo2",
          previewBuilt: false,
        };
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
    status.textContent = "상황을 바꿨습니다. 파일을 다시 올리면 선택한 조건으로 검사합니다.";
  });

  render(false);
  openFromLink();
  window.addEventListener("hashchange", openFromLink);
})();
