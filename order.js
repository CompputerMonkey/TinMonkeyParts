/* Controls the order button on each product. This is the only place to change it.
   status: "coming-soon", "buy" or "sold-out"
   link:   the product's Stripe Payment Link (https://buy.stripe.com/...)
   The name on the left is the listing's id in the HTML.
   Never put a Stripe secret key in this file. Everyone can read it. */
(function () {
  const PRODUCTS = {
    "power-steering-pump-seal-kit": { status: "coming-soon", link: "" }
  };

  Object.keys(PRODUCTS).forEach(function (id) {
    const product = PRODUCTS[id];
    const listing = document.getElementById(id);
    const action = listing && listing.querySelector(".order-action");
    if (!action) return;

    const canBuy = product.status === "buy" && product.link.startsWith("https://buy.stripe.com/");
    const soldOut = product.status === "sold-out";
    if (!canBuy && !soldOut) return; // The page already says Coming Soon.

    const badge = listing.querySelector("h2 .coming-soon");
    if (badge) {
      badge.textContent = canBuy ? "In Stock" : "Sold Out";
      badge.classList.toggle("in-stock", canBuy);
    }
    listing.querySelectorAll(".spec-table tr").forEach(function (row) {
      if (row.cells[0].textContent.trim() === "Availability") {
        row.cells[1].textContent = canBuy ? "In stock" : "Sold out";
      }
    });

    if (soldOut) {
      action.querySelector(".order-btn").textContent = "Sold Out";
      return;
    }

    const button = document.createElement("a");
    button.className = "order-btn";
    button.href = product.link;
    button.textContent = "Buy Now";
    const note = document.createElement("p");
    note.className = "order-note";
    note.textContent = "Secure checkout by Stripe";
    action.replaceChildren(button, note);
  });
})();