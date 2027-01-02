/* Runs on Cloudflare, not in the browser. It turns a cart into a Stripe checkout page, and counts what is left in stock.
   Prices and shipping always come from products.js and shipping.js, never from the browser, so they cannot be tampered with.
   The Stripe key is stored in Cloudflare as a secret named STRIPE_KEY. Never put it in this file. */
import { PRODUCTS, MAX_QUANTITY, TEST_STOCK } from "./products.js";
import { findZone, shippingCents } from "./shipping.js";

const STRIPE_VERSION = "2026-12-16.endive";
const SESSIONS_URL = "https://api.stripe.com/v1/checkout/sessions";
const STOCK_CACHE_SECONDS = 30;
const CHECKOUT_MINUTES = 60; // An unpaid checkout page closes after this long, so old ones cannot buy sold-out parts

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    if (url.pathname === "/api/checkout") return checkout(request, env, url);
    if (url.pathname === "/api/stock") return showStock(request, env, url, context);
    return env.ASSETS.fetch(request);
  }
};

/* ---------- Stock ---------- */

// Answers { "product-id": number left }. Saved briefly so that page views do not each ask Stripe.
async function showStock(request, env, url, context) {
  if (request.method !== "GET") return reply(405, { error: "Not allowed." });
  if (!env.STRIPE_KEY) return reply(503, { error: "Stock is not available." });
  const cacheKey = url.origin + "/api/stock";
  const saved = await caches.default.match(cacheKey);
  if (saved) return saved;
  try {
    const answer = Response.json(await countStock(env), {
      headers: { "Cache-Control": "public, max-age=" + STOCK_CACHE_SECONDS }
    });
    context.waitUntil(caches.default.put(cacheKey, answer.clone()));
    return answer;
  } catch (error) {
    console.error("Could not count stock", error.message);
    return reply(502, { error: "Stock is not available." });
  }
}

/* Stock left = stock in products.js minus everything sold in paid Stripe checkouts.
   Each checkout carries its product ids and quantities as metadata (see checkout below).
   A test key only sees test orders and a live key only sees real ones. */
async function countStock(env) {
  const sold = {};
  let after = "";
  let more = true;
  while (more) {
    const query = new URLSearchParams({ status: "complete", limit: "100" });
    if (after) query.set("starting_after", after);
    const response = await fetch(SESSIONS_URL + "?" + query, { headers: stripeHeaders(env) });
    const list = await response.json();
    if (!response.ok) throw new Error(list.error ? list.error.message : "Stripe error " + response.status);
    for (const session of list.data) {
      for (const id of Object.keys(PRODUCTS)) {
        sold[id] = (sold[id] || 0) + (Number((session.metadata || {})[id]) || 0);
      }
    }
    more = list.has_more && list.data.length > 0;
    if (more) after = list.data[list.data.length - 1].id;
  }

  const left = {};
  for (const [id, product] of Object.entries(PRODUCTS)) {
    const stock = isTest(env) && product.status === "coming-soon" ? TEST_STOCK : product.stock;
    left[id] = Math.max(0, stock - (sold[id] || 0));
  }
  return left;
}

function isTest(env) {
  return /^[rs]k_test_/.test(env.STRIPE_KEY);
}

function stripeHeaders(env) {
  return { Authorization: "Bearer " + env.STRIPE_KEY, "Stripe-Version": STRIPE_VERSION };
}

/* ---------- Checkout ---------- */

// Random, so nobody can guess another order or see how many there have been. Skips look-alikes such as 0 and O.
function makeOrderNumber(testMode) {
  const letters = "23456789BCDFGHJKMNPQRSTVWXYZABCD"; // 32 long, so each byte maps evenly
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), function (n) { return letters[n % 32]; }).join("");
  return (testMode ? "TEST-" : "RM-") + code;
}

async function checkout(request, env, url) {
  if (request.method !== "POST") return reply(405, { error: "Use the cart page to check out." });
  if (request.headers.get("Origin") !== url.origin) return reply(403, { error: "Please check out from the cart page." });
  if (!env.STRIPE_KEY) return reply(503, { error: "Checkout is not open yet." });

  const testMode = isTest(env);
  let cart = null;
  let zip = "";
  try {
    const sent = await request.json();
    cart = sent.items;
    zip = String(sent.zip);
  } catch {
    // Handled by findProblem
  }
  const problem = findProblem(cart, testMode);
  if (problem) return reply(400, { error: problem });
  if (!findZone(zip)) return reply(400, { error: "Please enter your 5-digit ZIP code." });
  const shipping = shippingCents(cart, zip);
  if (shipping === null) return reply(400, { error: "That order is too big to ship this way. Please email me." });

  const site = "https://" + url.host;
  const orderNumber = makeOrderNumber(testMode);
  const order = new URLSearchParams({
    mode: "payment",
    success_url: site + "/thank-you?order=" + orderNumber,
    cancel_url: site + "/cart",
    expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_MINUTES * 60,
    "shipping_address_collection[allowed_countries][0]": "US",
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][display_name]": "USPS Ground Advantage to ZIP " + zip,
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]": shipping,
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "usd",
    "custom_text[shipping_address][message]": `Shipping was priced for ZIP ${zip}. To ship somewhere else, go back to the cart and change it.`,
    "metadata[quoted_zip]": zip,
    "metadata[order_number]": orderNumber, // Read by the order tracker
    "payment_intent_data[description]": "Rock Monkey order " + orderNumber,
    "custom_fields[0][key]": "rocky",
    "custom_fields[0][type]": "text",
    "custom_fields[0][label][type]": "custom",
    "custom_fields[0][label][custom]": "Year and trim of your Rocky",
    "custom_fields[0][optional]": "true"
  });
  Object.entries(cart).forEach(([id, quantity], i) => {
    order.set(`line_items[${i}][quantity]`, quantity);
    order.set(`line_items[${i}][price_data][currency]`, "usd");
    order.set(`line_items[${i}][price_data][unit_amount]`, PRODUCTS[id].price);
    order.set(`line_items[${i}][price_data][product_data][name]`, PRODUCTS[id].name);
    order.set(`metadata[${id}]`, quantity); // Read by countStock
  });

  try {
    const left = await countStock(env);
    for (const [id, quantity] of Object.entries(cart)) {
      if (left[id] === 0) return reply(409, { error: PRODUCTS[id].name + " is out of stock. Please remove it from your cart." });
      if (quantity > left[id]) return reply(409, { error: `Only ${left[id]} left of ${PRODUCTS[id].name}. Please lower the quantity.` });
    }

    const response = await fetch(SESSIONS_URL, { method: "POST", headers: stripeHeaders(env), body: order });
    const session = await response.json();
    if (response.ok && session.url) return reply(200, { url: session.url });

    const reason = session.error ? session.error.message : "no details given";
    console.error("Stripe error", response.status, reason);
    if (testMode) return reply(502, { error: "Test mode. Stripe says: " + reason });
  } catch (error) {
    console.error("Could not reach Stripe", error.message);
    if (testMode) return reply(502, { error: "Test mode. Stripe says: " + error.message });
  }
  return reply(502, { error: "Checkout is not working right now. Please try again or email me." });
}

// Test keys may order Coming Soon items, so the shop can be tried out before it opens.
function findProblem(cart, testMode) {
  if (!cart || typeof cart !== "object" || Array.isArray(cart)) return "Your cart could not be read.";
  const items = Object.entries(cart);
  if (items.length === 0) return "Your cart is empty.";
  for (const [id, quantity] of items) {
    const product = Object.hasOwn(PRODUCTS, id) ? PRODUCTS[id] : null;
    if (!product) return "An item in your cart is no longer sold. Please refresh the page.";
    if (product.status !== "buy" && !(testMode && product.status === "coming-soon")) {
      return product.name + " is not available right now. Please remove it from your cart.";
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return "Please choose between 1 and " + MAX_QUANTITY + " of each item.";
    }
  }
  return "";
}

function reply(status, data) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}