/* Everything that can be bought on the site. Change prices, availability and sizes here.
   The name on the left is the listing's id in the HTML.
   name:     shown in the cart, at checkout, and in the order tracker
   price:    in cents, so $15 is 1500
   status:   "coming-soon", "buy" or "sold-out"
   weightOz: packed weight in ounces, including the mailer or box
   box:      packed size in inches: [length, width, height]
   ownBox:   true if the part is too big to share a package with another big part
   Anyone can read this file, so never put a Stripe key in it.

   THE WEIGHTS AND BOX SIZES BELOW ARE GUESSES.
   Measure each packed part and fix them before setting it to "buy". */
export const PRODUCTS = {
  "power-steering-pump-seal-kit": {
    name: "Power Steering Pump Seal Kit", price: 1500, status: "coming-soon", page: "kits.html",
    weightOz: 3, box: [7, 5, 1]
  },
  "starter-solenoid-rebuild-kit": {
    name: "Starter Solenoid Rebuild Kit", price: 1800, status: "coming-soon", page: "kits.html",
    weightOz: 10, box: [7, 5, 2]
  },
  "replacement-fan-shroud": {
    name: "Replacement Fan Shroud", price: 11000, status: "coming-soon", page: "parts.html",
    weightOz: 48, box: [20, 18, 8], ownBox: true
  },
  "hood-release-cable-retainer": {
    name: "Hood Release Cable Retainer (Dash Side)", price: 400, status: "coming-soon", page: "parts.html",
    weightOz: 1, box: [6, 4, 1]
  }
};

export const PACKAGING_CENTS = 0; // Added to each package for the box, tape and label
export const MAX_QUANTITY = 10;   // Most of one item in a single order