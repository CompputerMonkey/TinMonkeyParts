/* Category filter box, shared by every listing page.
   To put a listing in a category, set data-category on its <article>:
     <article class="kit-listing" data-category="electrical">
   A listing can be in more than one: data-category="electrical accessories" */
(function () {
  // Add, rename or reorder categories here. The first value is what data-category uses.
  const CATEGORIES = [
    ["electrical", "Electrical"],
    ["mechanical", "Mechanical"],
    ["suspension", "Suspension"],
    ["hardware", "Hardware"],
    ["accessories", "Accessories"],
    ["cosmetic", "Cosmetic"]
  ];

  const box = document.querySelector(".filter-box");
  if (!box) return;

  const listings = Array.from(document.querySelectorAll(".kit-listing"));
  const categoriesOf = function (listing) {
    return (listing.dataset.category || "").split(/\s+/);
  };

  const heading = document.createElement("h2");
  heading.textContent = "Filter Listings";

  const options = document.createElement("div");
  options.className = "filter-options";

  const inputs = CATEGORIES.map(function (category) {
    const count = listings.filter(function (listing) {
      return categoriesOf(listing).includes(category[0]);
    }).length;

    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = category[0];
    input.disabled = count === 0;
    input.autocomplete = "off";
    input.addEventListener("change", applyFilter);

    const label = document.createElement("label");
    label.append(input, " " + category[1] + " (" + count + ")");
    options.append(label);
    return input;
  });

  const status = document.createElement("p");
  status.className = "filter-status";
  status.setAttribute("role", "status");

  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "card-btn";
  clear.textContent = "Show All";
  clear.addEventListener("click", function () {
    inputs.forEach(function (input) { input.checked = false; });
    applyFilter();
  });

  function applyFilter() {
    const picked = inputs
      .filter(function (input) { return input.checked; })
      .map(function (input) { return input.value; });

    let shown = 0;
    listings.forEach(function (listing) {
      const match = picked.length === 0 || categoriesOf(listing).some(function (category) {
        return picked.includes(category);
      });
      listing.hidden = !match;
      if (match) shown++;
    });

    status.textContent = "Showing " + shown + " of " + listings.length;
    // The page height changed, so let background.js recalculate.
    window.dispatchEvent(new Event("resize"));
  }

  box.setAttribute("aria-label", "Filter listings");
  box.append(heading, options, status, clear);
  applyFilter();
})();
