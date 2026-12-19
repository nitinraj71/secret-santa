import { randomInt } from 'node:crypto';

export interface IdeaCatalogEntry {
  category: string;
  title: string;
  reason: string;
  minBudget: number;
  maxBudget: number;
}

export interface SuggestedIdea {
  title: string;
  reason: string;
}

export interface SuggestIdeasResult {
  isGeneral: boolean;
  ideas: SuggestedIdea[];
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  coffee: ['coffee', 'espresso', 'latte', 'cappuccino', 'french press', 'pour over', 'moka', 'roast', 'barista'],
  tea: ['tea', 'matcha', 'chai', 'oolong', 'chamomile', 'teapot', 'infuser'],
  books: ['book', 'books', 'novel', 'fiction', 'reading', 'kindle', 'biography', 'manga', 'comics'],
  desk: ['keyboard', 'mouse', 'desk', 'monitor', 'webcam', 'mousepad', 'desk mat', 'ergonomic', 'keycaps'],
  fitness: ['gym', 'fitness', 'workout', 'yoga', 'dumbbell', 'running', 'protein', 'shaker', 'skipping'],
  kitchen: ['kitchen', 'cooking', 'bake', 'baking', 'pan', 'knife', 'apron', 'whisk', 'air fryer'],
  music: ['music', 'guitar', 'vinyl', 'record', 'headphones', 'earbuds', 'speaker', 'ukulele', 'piano'],
  gaming: ['gaming', 'game', 'ps5', 'xbox', 'nintendo', 'switch', 'controller', 'steam', 'headset'],
  skincare: ['skincare', 'moisturizer', 'serum', 'sunscreen', 'lip balm', 'cleanser', 'face mask', 'lotion'],
  travel: ['travel', 'backpack', 'luggage', 'passport', 'packing', 'trip', 'flight', 'camping', 'neck pillow'],
  stationery: ['notebook', 'journal', 'pen', 'pens', 'fountain pen', 'planner', 'stationery', 'sketchbook', 'marker'],
  plants: ['plant', 'plants', 'succulent', 'planter', 'pot', 'gardening', 'seeds', 'bonsai', 'watering'],
  snacks: ['chocolate', 'chocolates', 'snack', 'snacks', 'cookies', 'nuts', 'popcorn', 'gourmet', 'honey'],
  tech: ['charger', 'cable', 'power bank', 'usb', 'ssd', 'adapter', 'stand', 'bluetooth', 'gadget'],
  decor: ['candle', 'candles', 'lamp', 'poster', 'frame', 'cushion', 'throw', 'fairy lights', 'mug'],
  boardgames: ['board game', 'board games', 'chess', 'cards', 'uno', 'puzzle', 'jigsaw', 'catan'],
};

const CATALOG: IdeaCatalogEntry[] = [
  // Coffee
  { category: 'coffee', title: 'Insulated Travel Coffee Tumbler', reason: 'Goes well with coffee gear.', minBudget: 200, maxBudget: 1200 },
  { category: 'coffee', title: 'Milk Frother Handheld Whisk', reason: 'Pairs nicely with home coffee setups.', minBudget: 200, maxBudget: 900 },
  { category: 'coffee', title: 'Specialty Arabica Coffee Beans Sampler', reason: 'A practical pick for coffee drinkers.', minBudget: 350, maxBudget: 1800 },
  { category: 'coffee', title: 'Digital Coffee Pour-Over Scale', reason: 'Useful for brewing coffee at home.', minBudget: 800, maxBudget: 3500 },

  // Tea
  { category: 'tea', title: 'Stainless Steel Loose-Leaf Tea Infuser', reason: 'Handy for loose-leaf tea.', minBudget: 150, maxBudget: 700 },
  { category: 'tea', title: 'Assorted Herbal Tea Gift Box', reason: 'Fits a tea-themed wishlist.', minBudget: 300, maxBudget: 1500 },
  { category: 'tea', title: 'Double-Wall Glass Tea Mug', reason: 'Goes well with tea accessories.', minBudget: 350, maxBudget: 1400 },

  // Books
  { category: 'books', title: 'Magnetic Clip-On Reading Light', reason: 'Useful for reading at night.', minBudget: 250, maxBudget: 1200 },
  { category: 'books', title: 'Leatherette Bookmark Set', reason: 'A small companion for physical books.', minBudget: 150, maxBudget: 600 },
  { category: 'books', title: 'Adjustable Tabletop Book Stand', reason: 'Helpful for comfortable reading.', minBudget: 450, maxBudget: 2000 },

  // Desk
  { category: 'desk', title: 'Extended Stitched Desk Mat', reason: 'Complements a keyboard and desk setup.', minBudget: 350, maxBudget: 1500 },
  { category: 'desk', title: 'Memory Foam Wrist Rest', reason: 'Pairs well with mechanical keyboards.', minBudget: 300, maxBudget: 1400 },
  { category: 'desk', title: 'LED Monitor Light Bar', reason: 'Brightens up a desk workspace.', minBudget: 900, maxBudget: 4000 },

  // Fitness
  { category: 'fitness', title: 'Microfiber Quick-Dry Gym Towel', reason: 'Practical for workouts and gym bags.', minBudget: 200, maxBudget: 900 },
  { category: 'fitness', title: 'Resistance Bands Set', reason: 'Easy add-on for home fitness.', minBudget: 300, maxBudget: 1500 },
  { category: 'fitness', title: 'Insulated Stainless Steel Sports Bottle', reason: 'Useful for workouts and daily hydration.', minBudget: 400, maxBudget: 1800 },

  // Kitchen
  { category: 'kitchen', title: 'Silicone Baking Mat Set', reason: 'Handy for home cooking and baking.', minBudget: 250, maxBudget: 1000 },
  { category: 'kitchen', title: 'Digital Kitchen Food Thermometer', reason: 'A useful tool for everyday cooking.', minBudget: 350, maxBudget: 1600 },
  { category: 'kitchen', title: 'Oil Sprayer Bottle for Cooking', reason: 'Pairs well with kitchen prep gear.', minBudget: 250, maxBudget: 1000 },

  // Music
  { category: 'music', title: 'Headphone Desk Hanger Clamp', reason: 'Keeps headphones tidy on a desk.', minBudget: 250, maxBudget: 1200 },
  { category: 'music', title: 'Hard-Shell Earbud Carrying Case', reason: 'Protects earbuds on the go.', minBudget: 200, maxBudget: 900 },
  { category: 'music', title: 'Compact Bluetooth Speaker', reason: 'A simple pick for music listening.', minBudget: 800, maxBudget: 3500 },

  // Gaming
  { category: 'gaming', title: 'Thumbstick Grip Caps Pack', reason: 'A small upgrade for game controllers.', minBudget: 150, maxBudget: 700 },
  { category: 'gaming', title: 'Controller Charging Dock', reason: 'Keeps gaming controllers ready.', minBudget: 600, maxBudget: 2500 },
  { category: 'gaming', title: 'RGB Headphone Stand', reason: 'Fits neatly into a gaming setup.', minBudget: 500, maxBudget: 2200 },

  // Skincare
  { category: 'skincare', title: 'Hydrating Sheet Mask Variety Pack', reason: 'Fits a skincare routine.', minBudget: 250, maxBudget: 1200 },
  { category: 'skincare', title: 'Microfiber Spa Headband', reason: 'Handy for daily skincare.', minBudget: 150, maxBudget: 600 },
  { category: 'skincare', title: 'Travel-Size Skincare Bottle Kit', reason: 'Useful for carrying skincare products.', minBudget: 250, maxBudget: 1000 },

  // Travel
  { category: 'travel', title: 'Compression Packing Cubes Set', reason: 'Helpful for organizing travel bags.', minBudget: 400, maxBudget: 1800 },
  { category: 'travel', title: 'Memory Foam Travel Neck Pillow', reason: 'Useful for flights and road trips.', minBudget: 400, maxBudget: 1600 },
  { category: 'travel', title: 'Digital Luggage Scale', reason: 'A handy tool before flights.', minBudget: 300, maxBudget: 1200 },

  // Stationery
  { category: 'stationery', title: 'Dotted Hardcover Notebook', reason: 'Goes well with pens and stationery.', minBudget: 250, maxBudget: 1000 },
  { category: 'stationery', title: 'Fine-Tip Gel Pens Set', reason: 'Pairs nicely with journals and planners.', minBudget: 200, maxBudget: 900 },
  { category: 'stationery', title: 'Canvas Pencil & Pen Pouch', reason: 'Keeps stationery organized.', minBudget: 250, maxBudget: 1000 },

  // Plants
  { category: 'plants', title: 'Ceramic Indoor Succulent Planter', reason: 'Fits a plant-friendly space.', minBudget: 250, maxBudget: 1200 },
  { category: 'plants', title: 'Long-Spout Plant Watering Can', reason: 'Useful for indoor plant care.', minBudget: 350, maxBudget: 1500 },
  { category: 'plants', title: 'Self-Watering Glass Bulbs Set', reason: 'Helps keep potted plants watered.', minBudget: 300, maxBudget: 1200 },

  // Snacks
  { category: 'snacks', title: 'Dark Chocolate Assortment Box', reason: 'A classic treat for snack lovers.', minBudget: 250, maxBudget: 1500 },
  { category: 'snacks', title: 'Roasted Almonds & Cashews Gift Tin', reason: 'A crowd-pleasing savory snack.', minBudget: 350, maxBudget: 1600 },
  { category: 'snacks', title: 'Gourmet Flavored Popcorn Tubs', reason: 'Fun for movie nights and snacking.', minBudget: 250, maxBudget: 1000 },

  // Tech
  { category: 'tech', title: 'Braided USB-C Fast Charging Cable', reason: 'Always useful for everyday devices.', minBudget: 200, maxBudget: 900 },
  { category: 'tech', title: 'Velcro Cable Organizer Straps', reason: 'Keeps charging cables neat.', minBudget: 150, maxBudget: 600 },
  { category: 'tech', title: 'Compact 10000mAh Power Bank', reason: 'Handy backup power for phones.', minBudget: 700, maxBudget: 2500 },

  // Decor
  { category: 'decor', title: 'Scented Soy Wax Jar Candle', reason: 'Adds warm ambiance to a room.', minBudget: 250, maxBudget: 1200 },
  { category: 'decor', title: 'Warm White LED Fairy Lights', reason: 'Simple cozy room decor.', minBudget: 200, maxBudget: 900 },
  { category: 'decor', title: 'Minimalist Ceramic Table Lamp', reason: 'Nice accent lighting for a room.', minBudget: 700, maxBudget: 3000 },

  // Boardgames
  { category: 'boardgames', title: 'Classic Card Game Party Pack', reason: 'Great for group game nights.', minBudget: 200, maxBudget: 1000 },
  { category: 'boardgames', title: 'Magnetic Travel Chess Set', reason: 'Compact and easy to carry.', minBudget: 350, maxBudget: 1500 },
  { category: 'boardgames', title: '1000-Piece Scenic Jigsaw Puzzle', reason: 'Fun for relaxing weekends.', minBudget: 400, maxBudget: 1600 },
];

const GENERAL_IDEAS: IdeaCatalogEntry[] = [
  { category: 'general', title: 'Ceramic Coffee & Tea Mug', reason: 'A versatile everyday gift.', minBudget: 150, maxBudget: 700 },
  { category: 'general', title: 'Scented Soy Wax Candle', reason: 'Fits most spaces and budgets.', minBudget: 200, maxBudget: 900 },
  { category: 'general', title: 'Assorted Gourmet Chocolates Box', reason: 'An easy, crowd-pleasing treat.', minBudget: 200, maxBudget: 1200 },
  { category: 'general', title: 'Cozy Fleece Throw Blanket', reason: 'Great for winter comfort.', minBudget: 400, maxBudget: 1800 },
  { category: 'general', title: 'Insulated Stainless Steel Flask', reason: 'Practical for work or travel.', minBudget: 400, maxBudget: 1800 },
  { category: 'general', title: 'Hardcover Dotted Notebook & Pen Set', reason: 'Useful for notes and planning.', minBudget: 250, maxBudget: 1000 },
  { category: 'general', title: 'Mini Desk Succulent with Pot', reason: 'Brightens up any desk.', minBudget: 250, maxBudget: 1000 },
  { category: 'general', title: 'Compact Wireless Bluetooth Speaker', reason: 'A popular pick for higher budgets.', minBudget: 800, maxBudget: 5000 },
  { category: 'general', title: 'Portable 10000mAh Power Bank', reason: 'Useful for anyone with a phone.', minBudget: 700, maxBudget: 3500 },
];

export function normalizeTitle(title: string): string {
  return title.toLowerCase().trim().replace(/\s+/g, ' ');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchCategories(wishlistTitles: string[]): Set<string> {
  const matched = new Set<string>();
  for (const raw of wishlistTitles) {
    const cleaned = raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!cleaned) continue;
    const tokens = new Set(cleaned.split(/\s+/));

    for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      for (const kw of keywords) {
        if (kw.includes(' ')) {
          const re = new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i');
          if (re.test(cleaned)) {
            matched.add(category);
            break;
          }
        } else if (tokens.has(kw)) {
          matched.add(category);
          break;
        }
      }
    }
  }
  return matched;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function filterByBudget(entries: IdeaCatalogEntry[], budget: number): IdeaCatalogEntry[] {
  const effectiveBudget = Number.isFinite(budget) && budget > 0 ? budget : 500;
  // Prefer items whose maxBudget <= effectiveBudget * 1.2 and minBudget <= effectiveBudget.
  const tight = entries.filter(
    (e) => e.minBudget <= effectiveBudget && e.maxBudget <= effectiveBudget * 1.25
  );
  if (tight.length > 0) return tight;

  // For very small budgets (e.g. ₹50) or very large budgets, fall back to closest available items.
  const sorted = [...entries].sort(
    (a, b) => Math.abs(a.minBudget - effectiveBudget) - Math.abs(b.minBudget - effectiveBudget)
  );
  return sorted.slice(0, Math.min(8, sorted.length));
}

function pickDiverseIdeas(
  pool: IdeaCatalogEntry[],
  excludedTitles: Set<string>,
  limit = 5
): SuggestedIdea[] {
  const filtered = pool.filter((e) => !excludedTitles.has(normalizeTitle(e.title)));
  const shuffled = shuffleInPlace([...filtered]);

  const picked: SuggestedIdea[] = [];
  const seenTitles = new Set<string>();
  const usedCategories = new Set<string>();

  // First pass: at most 1 idea per category for variety.
  for (const entry of shuffled) {
    if (picked.length >= limit) break;
    const norm = normalizeTitle(entry.title);
    if (seenTitles.has(norm) || usedCategories.has(entry.category)) continue;
    seenTitles.add(norm);
    usedCategories.add(entry.category);
    picked.push({ title: entry.title, reason: entry.reason });
  }

  // Second pass: fill up to `limit` if fewer than `limit` categories matched.
  for (const entry of shuffled) {
    if (picked.length >= limit) break;
    const norm = normalizeTitle(entry.title);
    if (seenTitles.has(norm)) continue;
    seenTitles.add(norm);
    picked.push({ title: entry.title, reason: entry.reason });
  }

  return picked;
}

export function buildAmazonSearchUrl(title: string): string {
  return `https://www.amazon.in/s?k=${encodeURIComponent(title.trim())}`;
}

export function suggestGiftIdeas(
  wishlistTitles: string[],
  budget: number
): SuggestIdeasResult {
  const excludedTitles = new Set(wishlistTitles.map(normalizeTitle));
  const matchedCategories = matchCategories(wishlistTitles);

  if (matchedCategories.size > 0) {
    const categoryPool = CATALOG.filter((e) => matchedCategories.has(e.category));
    const budgetMatched = filterByBudget(categoryPool, budget);
    const picked = pickDiverseIdeas(budgetMatched, excludedTitles, 5);
    if (picked.length > 0) {
      return { isGeneral: false, ideas: picked };
    }
  }

  const generalBudgetPool = filterByBudget(GENERAL_IDEAS, budget);
  const generalIdeas = pickDiverseIdeas(generalBudgetPool, excludedTitles, 5);
  if (generalIdeas.length > 0) {
    return { isGeneral: true, ideas: generalIdeas };
  }

  // Ultimate fallback if somehow every general item was on the wishlist.
  const fallback = pickDiverseIdeas(CATALOG, excludedTitles, 5);
  return { isGeneral: true, ideas: fallback };
}
