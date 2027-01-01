/* Wiring harness builder (wiring.html).
   Options are plain form fields in the HTML. Anything added to the form with a
   data-label shows up in the summary and the email automatically. */
(function () {
  // Change to true when you are ready to take quote requests.
  const QUOTES_OPEN = false;
  const SHOP_EMAIL = "rockmonkeyparts@gmail.com";

  const form = document.getElementById("harness-form");
  if (!form) return;

  const summary = document.getElementById("harness-summary");
  const button = document.getElementById("harness-quote");
  const customCheck = document.getElementById("custom-check");
  const customBox = document.getElementById("custom-box");
  const customText = document.getElementById("custom-text");

  function readChoices() {
    const choices = [["Harness", "Engine bay"]];
    form.querySelectorAll("select[data-label]").forEach(function (select) {
      choices.push([select.dataset.label, select.value || "Not chosen yet"]);
    });
    const addOns = Array.from(form.querySelectorAll("input[data-label]:checked"))
      .map(function (input) { return input.dataset.label; });
    choices.push(["Add-ons", addOns.length ? addOns.join(", ") : "None"]);
    if (customCheck.checked) {
      choices.push(["Custom request", customText.value.trim() || "Not described yet"]);
    }
    return choices;
  }

  function update() {
    customBox.hidden = !customCheck.checked;
    summary.replaceChildren();
    readChoices().forEach(function (choice) {
      const row = document.createElement("tr");
      const name = document.createElement("th");
      const value = document.createElement("td");
      name.scope = "row";
      name.textContent = choice[0];
      value.textContent = choice[1];
      row.append(name, value);
      summary.append(row);
    });
  }

  button.disabled = !QUOTES_OPEN;
  button.textContent = QUOTES_OPEN ? "Request a Quote" : "Request a Quote (Coming Soon)";

  form.addEventListener("input", update);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!QUOTES_OPEN) return;
    const lines = readChoices().map(function (choice) { return choice[0] + ": " + choice[1]; });
    const body = "Hi, I would like a quote for a wiring harness.\n\n" + lines.join("\n") + "\n\nMy name:\n";
    window.location.href = "mailto:" + SHOP_EMAIL +
      "?subject=" + encodeURIComponent("Wiring harness quote request") +
      "&body=" + encodeURIComponent(body.replace(/\n/g, "\r\n"));
  });

  update();
})();
