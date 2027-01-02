/* Shopping cart: the order boxes on the listings, the Cart tab, and the cart page.
   Products and prices are in products.js, and shipping is in shipping.js. Payment is handled by Stripe (see worker.js).
   To try the shop before it opens, go to kits.html?test=1. */
import { PRODUCTS, MAX_QUANTITY } from "./products.js";
import { findZone, shippingCents } from "./shipping.js";

const STORAGE_KEY = "rock-monkey-cart";
const ZIP_KEY = "rock-monkey-zip";
const TEST_KEY = "rock-monkey-test";
const page = new URLSearchParams(location.search);

// Test view lasts until the browser tab is closed
if (page.get("test") === "1") sessionStorage.setItem(TEST_KEY, "1");
const testing = sessionStorage.getItem(TEST_KEY) === "1";

let stock = null; // { id: number left }, or null if it could not be loaded. Checkout always checks again.

async function loadStock() {
  try {
    const response = await fetch("/api/stock", { signal: AbortSignal.timeout(6000) });
    stock = response.ok ? await response.json() : null;
  } catch {
    stock = null;
  }
}

// The most of one item that can go in the cart
function limitFor(id) {
  return stock && id in stock ? Math.min(MAX_QUANTITY, stock[id]) : MAX_QUANTITY;
}

function canBuy(id) {
  const product = Object.hasOwn(PRODUCTS, id) ? PRODUCTS[id] : null;
  return Boolean(product) && (product.status === "buy" || (testing && product.status === "coming-soon"));
}

function readCart() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    // Unreadable cart: start empty
  }
  return Object.fromEntries(Object.entries(saved).filter(function ([id, quantity]) {
    return canBuy(id) && Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
  }));
}

function saveCart(cart) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  showCartTab();
}

function money(cents) {
  return "$" + (cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2));
}

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/* ---------- Cart tab ---------- */

function showCartTab() {
  const tab = document.querySelector(".cart-tab");
  const count = Object.values(readCart()).reduce(function (sum, quantity) { return sum + quantity; }, 0);
  tab.textContent = "Cart (" + count + ")";
}

/* ---------- Order boxes on the listings ---------- */

function setUpListing(id) {
  const product = PRODUCTS[id];
  const listing = document.getElementById(id);
  const action = listing && listing.querySelector(".order-action");
  if (!action) return;

  listing.querySelector(".order-price").textContent = money(product.price);
  setSpec(listing, "Price", money(product.price));

  if (!canBuy(id)) return; // The page already says Coming Soon

  const limit = limitFor(id);
  const soldOut = limit === 0;
  const inStock = stock && id in stock ? stock[id] + " in stock" : "In stock";
  const badge = listing.querySelector("h2 .coming-soon");
  badge.textContent = soldOut ? "Out of Stock" : product.status === "buy" ? "In Stock" : "Test Mode";
  badge.classList.toggle("in-stock", product.status === "buy" && !soldOut);
  setSpec(listing, "Availability", soldOut ? "Out of stock" : inStock);

  const button = action.querySelector(".order-btn");
  if (soldOut) {
    button.textContent = "Out of Stock";
    return; // The button stays gray and cannot be clicked
  }

  const note = make("p", "order-note", inStock + ". Secure checkout by Stripe");
  note.setAttribute("role", "status");
  button.textContent = "Add to Cart";
  button.disabled = false;
  button.addEventListener("click", function () {
    const cart = readCart();
    const full = (cart[id] || 0) >= limit;
    if (!full) cart[id] = (cart[id] || 0) + 1;
    saveCart(cart);
    const link = make("a", "", "View cart");
    link.href = "cart.html";
    note.replaceChildren(full ? "You have all I can sell you right now in your cart. " : cart[id] + " in your cart. ", link);
  });
  action.append(note);
}

function setSpec(listing, title, value) {
  listing.querySelectorAll(".spec-table tr").forEach(function (row) {
    if (row.cells[0].textContent.trim() === title) row.cells[1].textContent = value;
  });
}

/* ---------- Cart page ---------- */

function showCart(box) {
  const cart = readCart();
  const ids = Object.keys(cart);
  if (ids.length === 0) {
    const shop = make("a", "card-btn", "View Rebuild Kits");
    shop.href = "kits.html";
    box.replaceChildren(make("p", "", "Your cart is empty."), shop);
    return;
  }

  let subtotal = 0;
  const list = make("ul", "cart-list");
  ids.forEach(function (id) {
    const product = PRODUCTS[id];
    subtotal += product.price * cart[id];

    const name = make("a", "cart-name", product.name);
    name.href = product.page + "#" + id;

    const quantity = make("select");
    quantity.setAttribute("aria-label", "Quantity of " + product.name);
    const limit = limitFor(id);
    for (let n = 1; n <= Math.max(limit, cart[id]); n++) quantity.add(new Option(n, n, false, n === cart[id]));
    quantity.addEventListener("change", function () {
      changeItem(box, id, Number(quantity.value));
    });

    const remove = make("button", "card-btn", "Remove");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + product.name);
    remove.addEventListener("click", function () { changeItem(box, id, 0); });

    if (cart[id] > limit) {
      name.append(make("span", "cart-short", limit === 0 ? "Out of stock. Please remove it." : "Only " + limit + " left. Please lower the quantity."));
    }

    const row = make("li");
    row.append(name, quantity, make("span", "cart-price", money(product.price * cart[id])), remove);
    list.append(row);
  });

  const zip = make("input");
  zip.type = "text";
  zip.inputMode = "numeric";
  zip.autocomplete = "postal-code";
  zip.maxLength = 5;
  zip.value = localStorage.getItem(ZIP_KEY) || "";
  const zipLabel = make("label", "cart-zip", "Ship to ZIP code ");
  zipLabel.append(zip);

  const totals = make("table", "spec-table");
  function showTotals() {
    const shipping = shippingCents(cart, zip.value);
    let shippingText = "Enter your ZIP code";
    if (shipping !== null) shippingText = money(shipping);
    else if (findZone(zip.value)) shippingText = "Too big to ship this way. Please email me.";
    else if (zip.value.length === 5) shippingText = "ZIP code not found";

    totals.replaceChildren();
    [["Items", money(subtotal)], ["Shipping (USPS Ground Advantage)", shippingText],
      ["Total", shipping === null ? "" : money(subtotal + shipping)]].forEach(function ([title, text]) {
      const row = totals.insertRow();
      row.append(make("th", "", title), make("td", "", text));
    });
  }
  zip.addEventListener("input", function () {
    zip.value = zip.value.replace(/\D/g, "");
    localStorage.setItem(ZIP_KEY, zip.value);
    showTotals();
  });
  showTotals();

  const button = make("button", "order-btn", "Check Out");
  button.type = "button";
  const note = make("p", "order-note", testing ? "Test mode: use card 4242 4242 4242 4242" : "Secure checkout by Stripe");
  note.setAttribute("role", "status");
  button.addEventListener("click", function () {
    if (!findZone(zip.value)) {
      note.textContent = "Please enter your 5-digit ZIP code.";
      zip.focus();
      return;
    }
    checkOut(button, note, zip.value);
  });

  box.replaceChildren(list, zipLabel, totals, button, note);
}

function changeItem(box, id, quantity) {
  const cart = readCart();
  if (quantity) cart[id] = quantity;
  else delete cart[id];
  saveCart(cart);
  showCart(box);
}

async function checkOut(button, note, zip) {
  button.disabled = true;
  button.textContent = "Opening checkout...";
  let problem = "Checkout is not working right now. Please try again or email me.";
  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: readCart(), zip: zip })
    });
    const answer = await response.json();
    if (answer.url) {
      location.assign(answer.url);
      return;
    }
    if (answer.error) problem = answer.error;
  } catch {
    // Keep the general message
  }
  button.disabled = false;
  button.textContent = "Check Out";
  note.textContent = problem;
}

/* ---------- Start ---------- */

// Stripe sends buyers back to the thank-you page with their order number in the address
const orderNumber = page.get("order") || "";
const orderLine = document.getElementById("order-number");
if (orderLine && /^(RM|TEST)-[A-Z0-9]{6}$/.test(orderNumber)) {
  localStorage.removeItem(STORAGE_KEY);
  orderLine.querySelector("strong").textContent = orderNumber;
  orderLine.hidden = false;
  document.getElementById("order-email").href += "%20" + orderNumber;
}
showCartTab();
if (Object.keys(PRODUCTS).some(canBuy) && document.querySelector(".order-action, #cart")) await loadStock();
Object.keys(PRODUCTS).forEach(setUpListing);

const cartBox = document.getElementById("cart");
if (cartBox) {
  showCart(cartBox);
  // Coming back from Stripe with the Back button can show an old copy of the page
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) loadStock().then(function () { showCart(cartBox); });
  });
}