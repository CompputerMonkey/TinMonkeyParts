/* Everything that can be bought on the site. Change prices and availability here.
   The name on the left is the listing's id in the HTML.
   name:   shown in the cart, at checkout, and in the order tracker
   price:  in cents, so $15 is 1500
   status: "coming-soon", "buy" or "sold-out"
   Anyone can read this file, so never put a Stripe key in it. */
export const PRODUCTS = {
  "power-steering-pump-seal-kit": {
    name: "Power Steering Pump Seal Kit", price: 1500, status: "coming-soon", page: "kits.html"
  },
  "starter-solenoid-rebuild-kit": {
    name: "Starter Solenoid Rebuild Kit", price: 1800, status: "coming-soon", page: "kits.html"
  },
  "replacement-fan-shroud": {
    name: "Replacement Fan Shroud", price: 11000, status: "coming-soon", page: "parts.html"
  },
  "hood-release-cable-retainer": {
    name: "Hood Release Cable Retainer (Dash Side)", price: 400, status: "coming-soon", page: "parts.html"
  }
};

export const SHIPPING_CENTS = 1200; // Flat rate per order
export const MAX_QUANTITY = 10;     // Most of one item in a single order