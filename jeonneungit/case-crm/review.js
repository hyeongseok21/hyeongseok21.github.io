(() => {
    const root = document.getElementById("crm-review-example");
    const navigation = root.querySelector("#crm-review-steps");
    const workarea = root.querySelector("#crm-review-workarea");
    const announcement = root.querySelector("#crm-review-status");
    const stages = [
      {
        title: "매핑 확인",
        issue: "내원경로 → 유입 경로",
        facts: [["Excel 컬럼", "내원경로"], ["LLM 제안", "유입 경로"]],
        followup: "이 양식에는 기존 규칙이 없습니다. 예시 값 ‘지인 소개’를 근거로 제안한 후보를 확인하세요.",
        approval: "매핑 승인"
      },
      {
        title: "고객 행 식별",
        issue: "이름과 휴대폰이 같은 행 2개",
        facts: [["Excel 18행", "고객번호 C-018 · 고객 A · 010-••••-1200"],
          ["Excel 42행", "고객번호 C-042 · 고객 A · 010-••••-1200"]],
        label: "원본 대조 결과",
        options: [["distinct", "별도 고객으로 처리 승인"]],
        followup: "고객번호 불일치 · 두 고객의 연결 기록 확인 필요"
      },
      {
        title: "참조값 결정",
        issue: "‘내원경로’ 값에 연결할 항목이 필요합니다",
        facts: [["원본 값", "지인 소개 · 8행"], ["대상 CRM", "유입 경로 · 소개 / 기타"]],
        label: "대상 유입 경로",
        options: [["referral", "소개"], ["other", "기타"]],
        followup: "이 값을 가진 8행에 같은 규칙을 적용합니다."
      },
      {
        title: "원본 보존",
        issue: "대응하는 표준 필드가 없는 컬럼 2개",
        facts: [["원본 컬럼", "비고 · 주 호소문제"], ["보존 예시", "이관 메모 · [비고] … [주 호소문제] …"]],
        label: "선택한 두 컬럼의 처리",
        options: [["memo", "원본 컬럼명을 붙여 이관 메모로 보존"], ["discard", "두 컬럼을 적재에서 제외"]],
        followup: "보존을 선택하면 비어 있지 않은 항목만 원래 컬럼명과 함께 표시됩니다."
      }
    ];
    const validationStep = stages.length;
    const labels = [...stages.map(stage => stage.title), "최종 검증"];
    let current = 0;
    let checked = false;
    let finished = false;
    let birth = "";
    let decisions = stages.map(() => "");

    function renderNavigation() {
      const unlocked = decisions.findIndex(decision => decision === "");
      navigation.innerHTML = labels.map((label, index) => {
        const complete = index === validationStep ? checked : Boolean(decisions[index]);
        const locked = unlocked !== -1 && index > unlocked;
        const status = complete ? "확정" : index === current ? "검토 중" : "대기";
        return '<li><button type="button" class="step" data-step="' + index + '"' +
          (index === current ? ' aria-current="step"' : '') + (locked || finished ? ' disabled' : '') +
          '><span>' + label + '</span><span class="state' + (complete ? ' done' : '') + '">' + status + '</span></button></li>';
      }).join("");
    }

    function render(focus = false) {
      renderNavigation();
      if (finished) {
        workarea.innerHTML = '<div class="step-content completed"><h3>고객 적재 완료 · 가상 예시</h3><p>검증을 통과한 값으로 업로드를 마쳤습니다. 예시 데이터는 실제 DB에 저장하지 않습니다.</p><button type="button" data-action="restart">다시 살펴보기</button></div>';
      } else if (current < validationStep) {
        const stage = stages[current];
        const choice = decisions[current];
        const facts = stage.facts.map(([term, value]) => "<div><dt>" + term + "</dt><dd>" + value + "</dd></div>").join("");
        const options = stage.options?.map(([value, label]) => '<option value="' + value + '"' +
          (choice === value ? " selected" : "") + ">" + label + "</option>").join("");
        const fields = options
          ? '<label>' + stage.label + '<select id="crm-choice"><option value="">선택하세요</option>' + options +
            '</select></label><label class="confirm" id="crm-discard-confirm" hidden><input type="checkbox">' +
            '<span>두 컬럼의 값이 이관 결과에서 빠짐을 확인</span></label>'
          : "";
        const heading = stage.approval
          ? '<h3>' + stage.issue + '</h3>'
          : '<h3>' + stage.title + '</h3><p class="issue">' + stage.issue + '</p>';
        const followup = stage.followup ? '<p class="muted">' + stage.followup + '</p>' : "";
        workarea.innerHTML = '<div class="step-content">' + heading + '<dl class="facts">' + facts + '</dl>' + followup + fields +
          '<div class="actions"><button type="button" class="primary" data-action="approve"' + (options ? ' disabled' : '') +
          '>' + (stage.approval || '확정하고 다음 단계로') + '</button></div></div>';
        if (options) refreshChoice();
      } else {
        workarea.innerHTML = '<div class="step-content"><h3>최종 검증</h3><p class="' + (checked ? 'done' : 'issue') + '">' +
          (checked ? '검증 통과 · 적재할 미리보기 확정' : '생년월일 형식 오류 · Excel 42행') +
          '</p><dl class="facts"><div><dt>원본 셀</dt><dd>생년월일 · 1992-13-04</dd></div><div><dt>원본 대조 후 확인한 값</dt><dd>1992-12-04</dd></div></dl>' +
          '<label>미리보기 값 수정<input type="date" id="crm-birth" min="1900-01-01" max="2026-12-07"></label>' +
          '<div class="actions"><button type="button" data-action="validate">이 값으로 재검증</button>' +
          '<button type="button" class="primary" data-action="finish"' + (checked ? '' : ' disabled') + '>적재 시뮬레이션</button></div>' +
          '<p class="muted" id="crm-error" role="status"></p></div>';
        workarea.querySelector("#crm-birth").value = birth;
      }
      if (focus) workarea.querySelector("select, input, button")?.focus();
    }

    function refreshChoice() {
      const value = workarea.querySelector("#crm-choice").value;
      const confirmation = workarea.querySelector("#crm-discard-confirm");
      confirmation.hidden = value !== "discard";
      workarea.querySelector('[data-action="approve"]').disabled =
        !value || (value === "discard" && !confirmation.querySelector("input").checked);
    }

    root.addEventListener("change", (event) => {
      if (event.target.closest("#crm-discard-confirm") || event.target.id === "crm-choice") refreshChoice();
      if (event.target.id === "crm-birth") {
        birth = event.target.value;
        if (checked) {
          checked = false;
          render();
          workarea.querySelector("#crm-birth").focus();
        }
      }
    });

    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      if (button.dataset.step !== undefined) {
        current = Number(button.dataset.step);
        announcement.textContent = labels[current];
        render(true);
        return;
      }
      switch (button.dataset.action) {
        case "approve": {
          const choice = workarea.querySelector("#crm-choice")?.value ?? "approved";
          if (decisions[current] !== choice) {
            decisions[current] = choice;
            for (let next = current + 1; next < decisions.length; next += 1) decisions[next] = "";
            checked = false;
          }
          current += 1;
          announcement.textContent = labels[current];
          render(true);
          break;
        }
        case "validate": {
          const input = workarea.querySelector("#crm-birth");
          if (input.value !== "1992-12-04" || !input.validity.valid) {
            workarea.querySelector("#crm-error").textContent = "이 예시에서 원본과 대조한 날짜는 1992-12-04입니다.";
            input.focus();
            return;
          }
          birth = input.value;
          checked = true;
          announcement.textContent = "검증 통과";
          render();
          workarea.querySelector('[data-action="finish"]').focus();
          break;
        }
        case "finish":
          finished = checked;
          announcement.textContent = "고객 적재 완료 · 가상 예시";
          render(true);
          break;
        case "restart":
          decisions = stages.map(() => "");
          birth = "";
          checked = false;
          finished = false;
          current = 0;
          announcement.textContent = labels[current];
          render(true);
          break;
      }
    });
    render();
  })();
