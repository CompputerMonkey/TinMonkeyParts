/* Runs on Cloudflare, not in the browser. It turns a cart into a Stripe checkout page.
   Prices and shipping always come from products.js and shipping.js, never from the browser, so they cannot be tampered with.
   The Stripe key is stored in Cloudflare as a secret named STRIPE_KEY. Never put it in this file. */
import { PRODUCTS, MAX_QUANTITY } from "./products.js";
import { findZone, shippingCents } from "./shipping.js";

const STRIPE_VERSION = "2026-12-16.endive";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/checkout") return checkout(request, env, url);
    return env.ASSETS.fetch(request);
  }
};

async function checkout(request, env, url) {
  if (request.method !== "POST") return reply(405, { error: "Use the cart page to check out." });
  if (request.headers.get("Origin") !== url.origin) return reply(403, { error: "Please check out from the cart page." });
  if (!env.STRIPE_KEY) return reply(503, { error: "Checkout is not open yet." });

  const testMode = /^[rs]k_test_/.test(env.STRIPE_KEY);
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
  const order = new URLSearchParams({
    mode: "payment",
    success_url: site + "/thank-you?order=placed",
    cancel_url: site + "/cart",
    "shipping_address_collection[allowed_countries][0]": "US",
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][display_name]": "USPS Ground Advantage to ZIP " + zip,
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]": shipping,
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "usd",
    "custom_text[shipping_address][message]": `Shipping was priced for ZIP ${zip}. To ship somewhere else, go back to the cart and change it.`,
    "metadata[quoted_zip]": zip,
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
  });

  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.STRIPE_KEY, "Stripe-Version": STRIPE_VERSION },
      body: order
    });
    const session = await response.json();
    if (response.ok && session.url) return reply(200, { url: session.url });

    const reason = session.error ? session.error.message : "no details given";
    console.error("Stripe error", response.status, reason);
    if (testMode) return reply(502, { error: "Test mode. Stripe says: " + reason });
  } catch (error) {
    console.error("Could not reach Stripe", error.message);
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