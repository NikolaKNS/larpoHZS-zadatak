const pick = selector => document.querySelector(selector);
const editor = pick("#draft, #revision");
if (editor) {
  const {first, second} = editor.elements;
  const render = () => {
    pick("#preview-first").textContent = first.value.trim() || "Prvo dugme";
    pick("#preview-second").textContent = second.value.trim() || "Drugo dugme";
    const unchanged = editor.id === "revision" &&
      [first, second].every(input => input.defaultValue === input.value.trim());
    second.setCustomValidity(unchanged ? "Izmeni bar jedno dugme." :
      first.value.trim() === second.value.trim() ? "Izaberi različite nazive." : "");
  };
  editor.addEventListener("input", render);
  render();
}

if (pick("#draft")) {
  const {choice} = editor.elements;
  const key = "korak-draft";
  const fields = ["choice", "first", "second", "reason", "question"];
  const save = () => {
    const values = Object.fromEntries(fields.map(k => [k, editor.elements[k].value]));
    sessionStorage.setItem(key, JSON.stringify(values));
  };
  const show = selector => {
    pick(selector).hidden = false;
    pick(selector).scrollIntoView({block: "start"});
  };
  const saved = JSON.parse(sessionStorage.getItem(key) || "null");
  if (saved) {
    for (const name of fields) editor.elements[name].value = saved[name];
    pick("#editor").hidden = false;
    pick("#prediction").hidden = false;
    editor.dispatchEvent(new Event("input"));
  }
  for (const button of document.querySelectorAll("[data-vote]")) {
    button.onclick = () => {
      choice.value = button.dataset.vote;
      for (const other of document.querySelectorAll("[data-vote]")) {
        other.setAttribute("aria-pressed", other === button);
      }
      show("#prediction");
    };
  }
  for (const button of document.querySelectorAll("[data-guess]")) {
    button.onclick = () => {
      pick("#result").textContent = "Tvoja prognoza za početnike · " + button.dataset.guess;
      save();
      show("#editor");
    };
  }
  pick("#share").onclick = async () => {
    const link = location.origin + "/challenge/";
    try {
      await navigator.clipboard.writeText(link);
      pick("#notice").textContent = "Link do praznog izazova je kopiran.";
    } catch {
      pick("#notice").textContent = link;
    }
  };
  pick("#save").onclick = () => {
    save();
    pick("#notice").textContent = "Sačuvano u ovoj kartici. Pokaži nastavniku na sledećem času.";
  };
  editor.addEventListener("input", save);
  editor.addEventListener("submit", save);
  pick('a[href="#mentor"]')?.addEventListener("click", () => pick("#mentor").open = true);
}
