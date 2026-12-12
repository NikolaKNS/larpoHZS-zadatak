const picker = document.querySelector(".switch");
document.addEventListener("click", event => {
  if (!picker.contains(event.target)) picker.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") picker.open = false;
});

const feed = document.querySelector("#feed");
if (feed) {
  const find = selector => feed.querySelector(selector);
  const saved = feed.dataset.saved === "yes";
  const cards = [...feed.querySelectorAll(".offer")];
  const filters = find("#filters");
  const filterButton = find("#filter-btn");
  const layout = find("#layout-btn");
  const toast = find("#toast");
  const url = new URL(location.href);
  let current = url.searchParams.get("offer");
  let grid = url.searchParams.get("view") === "grid";
  let visible, timer;
  function notify(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => toast.hidden = true, 2500);
  }
  function draw() {
    const choices = [...new FormData(filters)].filter(([,value]) => value);
    visible = cards.filter(card => (!saved || !card.dataset.removed) &&
      choices.every(([name, value]) => card.dataset[name] === value));
    if (!visible.some(card => card.dataset.offer === current)) {
      current = visible[0]?.dataset.offer;
    }
    feed.classList.toggle("grid", grid);
    for (const card of cards) {
      card.hidden = !visible.includes(card) || (!grid && current !== card.dataset.offer);
    }
    layout.title = grid ? "Prikaži jednu po jednu" : "Prikaži mrežu";
    layout.setAttribute("aria-label", layout.title);
    layout.querySelector("use").setAttribute("href", grid ? "#cards" : "#grid");
    find("#empty").hidden = visible.length > 0;
    find("#controls").hidden = grid || visible.length < 2;
    const index = visible.findIndex(card => card.dataset.offer === current);
    find("#pages").textContent = (index + 1) + " / " + visible.length;
    filterButton.classList.toggle("active", choices.length > 0);
    if (current) url.searchParams.set("offer", current);
    else url.searchParams.delete("offer");
    if (grid) url.searchParams.set("view", "grid");
    else url.searchParams.delete("view");
    history.replaceState(null, "", url);
  }
  function move(step) {
    if (grid || visible.length < 2) return;
    const index = visible.findIndex(card => card.dataset.offer === current);
    current = visible[(index + step + visible.length) % visible.length].dataset.offer;
    draw();
  }
  filterButton.onclick = () => {
    filters.hidden = !filters.hidden;
    filterButton.setAttribute("aria-expanded", !filters.hidden);
  };
  layout.onclick = () => { grid = !grid; draw(); };
  filters.onchange = draw;
  filters.onreset = () => setTimeout(draw);
  find(".prev").onclick = () => move(-1);
  find(".next").onclick = () => move(1);
  document.addEventListener("keydown", event => {
    if (picker.open || event.target.matches("select, input, textarea") || event.altKey) return;
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  });
  for (const card of cards) {
    const bookmark = card.querySelector(".bookmark");
    if (bookmark) bookmark.onsubmit = async event => {
      event.preventDefault();
      const button = bookmark.querySelector("button");
      if (button.disabled) return;
      button.disabled = true;
      const add = bookmark.elements.save.value === "yes";
      try {
        const response = await fetch(bookmark.action, {method: "POST", headers: {Accept: "application/json"}, body: new FormData(bookmark)});
        if (!response.ok) throw new Error();
        button.setAttribute("aria-pressed", add);
        button.title = add ? "Ukloni iz sačuvanih" : "Sačuvaj";
        bookmark.elements.save.value = add ? "no" : "yes";
        if (saved && !add) card.dataset.removed = "yes";
        notify(add ? "Prilika je sačuvana." : "Uklonjeno iz sačuvanih.");
        draw();
      } catch {
        notify("Čuvanje nije uspelo. Osveži stranicu i pokušaj ponovo.");
      } finally {
        button.disabled = false;
      }
    };
    let start;
    card.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive: true});
    card.addEventListener("touchend", event => {
      if (!start || grid) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      if (event.target.closest(".poster") && dy < -55 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        move(1);
      } else if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) move(1);
        else if (bookmark && bookmark.elements.save.value === "yes") bookmark.requestSubmit();
        else if (!bookmark) move(-1);
        else notify("Prilika je već sačuvana.");
      }
    });
  }
  if (current && !cards.some(card => card.dataset.offer === current)) {
    notify("Ta prilika više nije dostupna.");
  }
  draw();
}
