/* Everything that can be bought on the site. Change prices, availability and sizes here.
   The name on the left is the listing's id in the HTML.
   name:     shown in the cart, at checkout, and in the order tracker
   price:    in cents, so $15 is 1500
   status:   "coming-soon" or "buy"
   stock:    how many you have EVER put up for sale, not how many are left.
             Website orders are subtracted automatically, so 10 here with 4 sold shows "6 in stock".
             Made 5 more? Add 5. Sold one somewhere else, or one broke? Subtract 1.
             At zero left, the listing changes to Out of Stock by itself.
   weightOz: packed weight in ounces, including the mailer or box
   box:      packed size in inches: [length, width, height]
   ownBox:   true if the part is too big to share a package with another big part
   Anyone can read this file, so never put a Stripe key in it.

   THE WEIGHTS AND BOX SIZES BELOW ARE GUESSES.
   Measure each packed part and fix them before setting it to "buy". */
export const PRODUCTS = {
  "power-steering-pump-seal-kit": {
    name: "Power Steering Pump Seal Kit", price: 1500, status: "coming-soon", stock: 0, page: "kits.html",
    weightOz: 3, box: [7, 5, 1]
  },
  "starter-solenoid-rebuild-kit": {
    name: "Starter Solenoid Rebuild Kit", price: 1800, status: "coming-soon", stock: 0, page: "kits.html",
    weightOz: 10, box: [7, 5, 2]
  },
  "replacement-fan-shroud": {
    name: "Replacement Fan Shroud", price: 11000, status: "coming-soon", stock: 0, page: "parts.html",
    weightOz: 48, box: [20, 18, 8], ownBox: true
  },
  "hood-release-cable-retainer": {
    name: "Hood Release Cable Retainer (Dash Side)", price: 400, status: "coming-soon", stock: 0, page: "parts.html",
    weightOz: 1, box: [6, 4, 1]
  }
};

export const PACKAGING_CENTS = 0; // Added to each package for the box, tape and label
export const TEST_STOCK = 3;      // Pretend stock for trying out Coming Soon items with a Stripe test key
export const MAX_QUANTITY = 10;   // Most of one item in a single order