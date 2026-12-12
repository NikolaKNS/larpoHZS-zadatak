const application = document.querySelector("#apply");
if (application) {
  const {partner, contribution, answer, project} = application.elements;
  const button = application.querySelector("button");
  const soloText = button.textContent;
  const display = () => {
    const pair = Boolean(partner?.value);
    application.querySelectorAll("[data-pair]").forEach(node => node.hidden = !pair);
    if (contribution) contribution.required = pair;
    button.textContent = pair ? "Pošalji poziv →" : soloText;
    application.querySelectorAll("[data-project]").forEach(node => {
      node.hidden = node.dataset.project !== project.value;
    });
  };
  display();
  application.addEventListener("change", display);
  if (answer) {
    const key = application.dataset.draft;
    try {
      if (!answer.value) answer.value = sessionStorage.getItem(key) || "";
      answer.addEventListener("input", () => sessionStorage.setItem(key, answer.value));
    } catch {
      // The form also works with browser storage disabled.
    }
  }
}
