import type { Category, Product } from './types';

// SAMPLE catalogue — shown only in demo mode (no Supabase env) or until real
// products are added in Admin. Every sample product is labelled as sample in
// the UI and can be replaced/deleted via Admin → Products.
export const SAMPLE_CATEGORIES: Category[] = [
  { id: 'cat-kitchen', name: 'Kitchen & Dining', slug: 'kitchen-dining', description: 'Boards, coasters and table pieces for everyday rituals.' },
  { id: 'cat-decor', name: 'Wall & Home Decor', slug: 'wall-home-decor', description: 'Clocks, mirrors and carved pieces that warm a room.' },
  { id: 'cat-furniture', name: 'Furniture', slug: 'furniture', description: 'Small-batch tables and statement pieces.' },
  { id: 'cat-gifts', name: 'Gifts & Keepsakes', slug: 'gifts-keepsakes', description: 'Engraved, personal, made to be kept.' },
];

const care = 'Wipe with a soft dry cloth. Keep away from prolonged moisture and direct harsh sunlight. Re-oil occasionally with food-safe mineral oil where noted.';
function p(partial: Omit<Product, 'images' | 'published' | 'isSample' | 'care'> & { img: string }): Product {
  const { img, ...rest } = partial;
  return { ...rest, care, published: true, isSample: true, images: [`/products/${img}-1.svg`, `/products/${img}-2.svg`] };
}

export const SAMPLE_PRODUCTS: Product[] = [
  p({ id: 'sample-1', slug: 'walnut-serving-board', name: 'Walnut Serving Board (Sample)', img: 'walnut-serving-board', description: 'A hand-finished serving board with softened edges and a natural oil finish — sample listing, replace with your real product in Admin.', price: 4850, compareAtPrice: 5900, categorySlug: 'kitchen-dining', categoryName: 'Kitchen & Dining', stock: 6, availability: 'in_stock', dimensions: '40 × 25 × 2 cm', woodType: 'Walnut', finish: 'Food-safe natural oil', productionTime: 'Ready to ship in 2–3 days', featured: true }),
  p({ id: 'sample-2', slug: 'sheesham-wall-clock', name: 'Sheesham Wall Clock (Sample)', img: 'sheesham-wall-clock', description: 'Solid sheesham clock with hand-carved hour markers and a quiet sweep movement — sample listing.', price: 7200, categorySlug: 'wall-home-decor', categoryName: 'Wall & Home Decor', stock: 3, availability: 'in_stock', dimensions: '32 cm diameter × 4 cm', woodType: 'Sheesham (Indian rosewood)', finish: 'Matte lacquer', productionTime: 'Ready to ship in 2–3 days', featured: true }),
  p({ id: 'sample-3', slug: 'carved-jewellery-box', name: 'Carved Jewellery Box (Sample)', img: 'carved-jewellery-box', description: 'One-of-a-kind carved box with velvet-lined compartments. When it sells, it is gone — sample listing.', price: 6400, categorySlug: 'gifts-keepsakes', categoryName: 'Gifts & Keepsakes', stock: 1, availability: 'one_of_a_kind', dimensions: '24 × 16 × 10 cm', woodType: 'Sheesham', finish: 'Hand-rubbed wax', productionTime: 'One piece only — ships in 2–3 days', featured: true }),
  p({ id: 'sample-4', slug: 'mango-wood-lamp', name: 'Mango Wood Table Lamp (Sample)', img: 'mango-wood-lamp', description: 'Turned mango-wood base with a warm linen shade, made to order in our workshop — sample listing.', price: 9800, categorySlug: 'wall-home-decor', categoryName: 'Wall & Home Decor', stock: 0, availability: 'made_to_order', dimensions: '48 cm height, 28 cm shade', woodType: 'Mango wood', finish: 'Natural oil + linen shade', productionTime: 'Made to order in 10–14 days', featured: true }),
  p({ id: 'sample-5', slug: 'rustic-coffee-table', name: 'Rustic Coffee Table (Sample)', img: 'rustic-coffee-table', description: 'Chunky solid-wood coffee table, built to order to your size — sample listing.', price: 38500, categorySlug: 'furniture', categoryName: 'Furniture', stock: 0, availability: 'made_to_order', dimensions: '110 × 60 × 42 cm (custom sizes available)', woodType: 'Sheesham', finish: 'Hardwax oil', productionTime: 'Made to order in 3–4 weeks', featured: false }),
  p({ id: 'sample-6', slug: 'engraved-name-plate', name: 'Engraved Name Plate (Sample)', img: 'engraved-name-plate', description: 'Personalised engraved name plate for homes and offices. Add your text via Custom Order — sample listing.', price: 2950, categorySlug: 'gifts-keepsakes', categoryName: 'Gifts & Keepsakes', stock: 0, availability: 'made_to_order', dimensions: '30 × 10 × 2 cm', woodType: 'Mango wood', finish: 'Matte lacquer', productionTime: 'Made to order in 5–7 days', featured: false }),
  p({ id: 'sample-7', slug: 'wooden-coaster-set', name: 'Wooden Coaster Set of 6 (Sample)', img: 'wooden-coaster-set', description: 'Set of six end-grain coasters with a matching holder — sample listing.', price: 1850, categorySlug: 'kitchen-dining', categoryName: 'Kitchen & Dining', stock: 14, availability: 'in_stock', dimensions: '10 cm diameter each', woodType: 'Mixed hardwood offcuts', finish: 'Food-safe natural oil', productionTime: 'Ready to ship in 2–3 days', featured: false }),
  p({ id: 'sample-8', slug: 'hand-carved-mirror', name: 'Hand-Carved Mirror (Sample)', img: 'hand-carved-mirror', description: 'A single hand-carved mirror frame — no two are ever alike. Sample listing.', price: 12400, categorySlug: 'wall-home-decor', categoryName: 'Wall & Home Decor', stock: 1, availability: 'one_of_a_kind', dimensions: '70 × 50 cm', woodType: 'Walnut', finish: 'Hand-rubbed wax', productionTime: 'One piece only — ships in 3–5 days', featured: false }),
];

// Sample reviews are illustrative placeholders for demo mode only and are
// labelled as such wherever they appear. Replace with real reviews.
export const SAMPLE_REVIEWS = [
  { name: 'Sample review — Ayesha, Lahore', text: 'The grain on my serving board is even more beautiful in person. This is placeholder text for demo mode.', product: 'Walnut Serving Board' },
  { name: 'Sample review — Bilal, Karachi', text: 'Ordered an engraved plate as a gift; finish felt premium and handmade. Placeholder text for demo mode.', product: 'Engraved Name Plate' },
  { name: 'Sample review — Mahnoor, Islamabad', text: 'You can tell a person made this, not a factory. Placeholder text for demo mode.', product: 'Sheesham Wall Clock' },
];
