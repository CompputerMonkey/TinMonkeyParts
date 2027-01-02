/* Works out the shipping price from the cart and the customer's ZIP code.
   Used by the cart page (to show it) and by worker.js (to charge it), so the two always match. */
import { PRODUCTS, PACKAGING_CENTS } from "./products.js";
import { WEIGHT_RATES, CUBIC_RATES, ZONES } from "./shipping-rates.js";

// Returns 1 to 9, or 0 if it is not a US ZIP code
export function findZone(zip) {
  if (!/^\d{5}$/.test(zip)) return 0;
  const start = Number(zip.slice(0, 3));
  for (const entry of ZONES.trim().split(/\s+/)) {
    const [first, last, zone] = entry.split(/[-=]/).map(Number);
    if (start >= first && start <= last) return zone;
  }
  return 0;
}

// Price in cents, rounded up to a whole dollar, or null if the ZIP is not valid or the order is too heavy for USPS
export function shippingCents(cart, zip) {
  const zone = findZone(zip);
  if (!zone) return null;
  let total = 0;
  for (const parcel of packParcels(cart)) {
    const price = parcelCents(parcel, zone);
    if (price === null) return null;
    total += price + PACKAGING_CENTS;
  }
  return Math.ceil(total / 100) * 100;
}

/* Big parts (ownBox) each get their own box, and small parts ride along in the first one.
   With no big parts, all the small parts share one package. */
function packParcels(cart) {
  const big = [];
  const small = { weightOz: 0, volume: 0, longest: 0 };
  Object.entries(cart).forEach(function ([id, quantity]) {
    const { weightOz, box, ownBox } = PRODUCTS[id];
    const volume = box[0] * box[1] * box[2];
    const longest = Math.max(...box);
    if (ownBox) {
      for (let n = 0; n < quantity; n++) big.push({ weightOz, volume, longest });
      return;
    }
    small.weightOz += weightOz * quantity;
    small.volume += volume * quantity;
    small.longest = Math.max(small.longest, longest);
  });
  if (big.length === 0) return [small];
  big[0].weightOz += small.weightOz;
  return big;
}

function parcelCents({ weightOz, volume, longest }, zone) {
  const cubicFeet = volume / 1728;
  let pounds = weightOz < 16 ? 0 : Math.ceil(weightOz / 16);
  // Boxes over 1 cubic foot are charged by size when that is more than the real weight
  if (cubicFeet > 1) pounds = Math.max(pounds, Math.ceil(volume / 139));
  if (pounds > 70) return null;

  let price = WEIGHT_RATES[pounds][zone - 1];
  if (cubicFeet <= 1 && longest <= 22 && weightOz <= 320) {
    const size = Math.max(1, Math.ceil(Number((cubicFeet * 10).toFixed(6))));
    price = Math.min(price, CUBIC_RATES[size - 1][zone - 1]);
  }

  // USPS fees for long or bulky boxes
  if (longest > 30) price += 1000;
  else if (longest > 22) price += 450;
  if (cubicFeet > 2) price += 2100;
  return price;
}