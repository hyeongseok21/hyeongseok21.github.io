(() => {
  const tabList = document.querySelector(".obs-part-tabs");
  const tabs = [...tabList.querySelectorAll("a")];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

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

  function followFragment() {
    let fragment;
    try {
      fragment = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const id = fragment || new URLSearchParams(location.search).get("note");
    const target = id && document.getElementById(id);
    const index = target ? panels.findIndex(panel => panel.contains(target)) : -1;
    const wasHidden = index >= 0 && Boolean(target.closest("[hidden]"));
    selectTab(Math.max(index, 0));

    if (index < 0) return;
    const destination = target === panels[index] ? tabList : target;
    let opened = false;
    for (let parent = target.closest("details"); parent; parent = parent.parentElement.closest("details")) {
      if (!parent.open) {
        parent.open = true;
        opened = true;
      }
    }
    if (opened || wasHidden || !fragment || destination === tabList) {
      requestAnimationFrame(() => destination.scrollIntoView());
    }
  }

  selectTab(0);
  followFragment();
  window.addEventListener("hashchange", followFragment);
  window.addEventListener("popstate", followFragment);
})();
