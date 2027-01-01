/* Wiring harness builder (wiring.html).
   The options are plain form fields in the HTML:
   - select[data-label]            one row in the summary
   - fieldset[data-choice]         pick-one section; its checked radio is the row's value
   - .harness-parts[data-for=ID]   extra part checkboxes, only offered when radio ID is picked
   - input[data-addon]             listed in the "Extras" row */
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
  const partsOptions = Array.from(form.querySelectorAll(".harness-parts"));

  function isOffered(option) {
    return document.getElementById(option.dataset.for).checked;
  }

  function readChoices() {
    const choices = [["Harness", "Engine bay"]];

    form.querySelectorAll("select[data-label]").forEach(function (select) {
      choices.push([select.dataset.label, select.value || "Not chosen yet"]);
    });

    form.querySelectorAll("fieldset[data-choice]").forEach(function (section) {
      let value = section.querySelector("input[type=radio]:checked").value;
      const offered = Array.from(section.querySelectorAll(".harness-parts")).filter(isOffered);
      if (offered.length) {
        const parts = offered
          .map(function (option) { return option.querySelector("input"); })
          .filter(function (input) { return input.checked; })
          .map(function (input) { return input.value; });
        value += parts.length ? " + " + parts.join(" + ") : " (wiring only)";
      }
      choices.push([section.dataset.choice, value]);
    });

    const extras = Array.from(form.querySelectorAll("input[data-addon]:checked"))
      .map(function (input) { return input.dataset.addon; });
    choices.push(["Extras", extras.length ? extras.join(", ") : "None"]);

    if (customCheck.checked) {
      choices.push(["Custom request", customText.value.trim() || "Not described yet"]);
    }
    return choices;
  }

  function update() {
    customBox.hidden = !customCheck.checked;
    partsOptions.forEach(function (option) { option.hidden = !isOffered(option); });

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
