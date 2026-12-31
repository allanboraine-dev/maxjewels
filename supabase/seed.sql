-- ============================================================================
-- Max Jewels — Sample Seed Data (Idempotent)
-- Safe to run repeatedly in Supabase SQL Editor after 001_max_jewels.sql.
-- ============================================================================

insert into public.categories (slug, name, sort_order)
values
  ('bracelets', 'Bracelets', 1),
  ('earrings', 'Earrings', 2),
  ('necklaces', 'Necklaces', 3)
on conflict (slug) do nothing;

with cat as (
  select id, slug from public.categories
)
insert into public.products (slug, title, category_id, description, finish, is_active, is_featured)
values
  (
    'kimberley-tennis-bracelet',
    'Kimberley Tennis Bracelet',
    (select id from cat where slug = 'bracelets'),
    'Hand-set brilliance inspired by the Diamond City. Articulated four-prong links engineered to drape flush against the wrist with a concealed double-safety clasp.',
    '18k Gold Vermeil',
    true,
    true
  ),
  (
    'solstice-cuff-bangle',
    'Solstice Cuff Bangle',
    (select id from cat where slug = 'bracelets'),
    'Sculptural hinged oval cuff forged for crisp daily stacking or solo evening poise. Mirror-polished interior edges ensure effortless wear.',
    'Sterling Silver',
    true,
    false
  ),
  (
    'aurora-herringbone-bracelet',
    'Aurora Herringbone Bracelet',
    (select id from cat where slug = 'bracelets'),
    'Liquid-ribbon chain that catches candlelit reflections from every angle. Weighted perfectly so it stays flat and luminous.',
    'Rose Gold',
    true,
    true
  ),
  (
    'nocturne-drop-earrings',
    'Nocturne Drop Earrings',
    (select id from cat where slug = 'earrings'),
    'Elongated baguette silhouettes suspended from precision lever-backs. Designed for featherlight movement and unmistakable evening presence.',
    '18k Gold Vermeil',
    true,
    true
  ),
  (
    'celeste-huggie-hoops',
    'Celeste Huggie Hoops',
    (select id from cat where slug = 'earrings'),
    'Architectural mini hoops lined with pavé stones along the outer curve. Click-top closure for seamless day-to-night wear.',
    'Rhodium Plated',
    true,
    false
  ),
  (
    'vermeil-sculpted-studs',
    'Vermeil Sculpted Studs',
    (select id from cat where slug = 'earrings'),
    'Modern teardrop dome studs hollowed for cloud-light comfort while projecting bold, fluid reflections.',
    'Rose Gold',
    true,
    false
  ),
  (
    'sovereign-medallion-necklace',
    'Sovereign Medallion Necklace',
    (select id from cat where slug = 'necklaces'),
    'Brushed heirloom coin pendant hung from a diamond-cut cable chain with adjustable jump rings for effortless layering.',
    '18k Gold Vermeil',
    true,
    true
  ),
  (
    'lumina-pendant-chain',
    'Lumina Pendant Chain',
    (select id from cat where slug = 'necklaces'),
    'A floating solitaire bezel suspended on a gossamer box chain. Understated luxury tailored for both linen shirts and black tie.',
    'Sterling Silver',
    true,
    true
  ),
  (
    'obsidian-lariat-necklace',
    'Obsidian Lariat Necklace',
    (select id from cat where slug = 'necklaces'),
    'Y-shaped evening lariat anchored by a faceted onyx drop. Adjustable slider bead lets you tailor the neckline depth in seconds.',
    'Rhodium Plated',
    true,
    false
  )
on conflict (slug) do update
  set title = excluded.title,
      category_id = excluded.category_id,
      description = excluded.description,
      finish = excluded.finish,
      is_active = excluded.is_active,
      is_featured = excluded.is_featured;

-- Product Variants (SKUs are unique natural keys)
with prod as (
  select id, slug from public.products
)
insert into public.product_variants (product_id, sku, label, price_cents_zar, stock_qty, image_urls)
values
  ((select id from prod where slug = 'kimberley-tennis-bracelet'), 'MJ-BR-001-16', '16 cm — Small', 245000, 6, array['/images/bracelet-tennis.jpg']),
  ((select id from prod where slug = 'kimberley-tennis-bracelet'), 'MJ-BR-001-18', '18 cm — Medium', 265000, 2, array['/images/bracelet-tennis.jpg']),
  ((select id from prod where slug = 'solstice-cuff-bangle'), 'MJ-BR-002-SM', 'Small Oval', 185000, 8, array['/images/bracelet-cuff.jpg']),
  ((select id from prod where slug = 'solstice-cuff-bangle'), 'MJ-BR-002-ML', 'Medium/Large Oval', 195000, 4, array['/images/bracelet-cuff.jpg']),
  ((select id from prod where slug = 'aurora-herringbone-bracelet'), 'MJ-BR-003-17', '17 cm', 149000, 3, array['/images/bracelet-chain.jpg']),
  ((select id from prod where slug = 'aurora-herringbone-bracelet'), 'MJ-BR-003-19', '19 cm', 159000, 7, array['/images/bracelet-chain.jpg']),

  ((select id from prod where slug = 'nocturne-drop-earrings'), 'MJ-ER-001-PR', 'Pair — 32 mm Drop', 175000, 5, array['/images/earring-drop.jpg']),
  ((select id from prod where slug = 'nocturne-drop-earrings'), 'MJ-ER-001-XL', 'Pair — 44 mm Drop', 210000, 2, array['/images/earring-drop.jpg']),
  ((select id from prod where slug = 'celeste-huggie-hoops'), 'MJ-ER-002-12', '12 mm Pair', 129000, 9, array['/images/earring-hoop.jpg']),
  ((select id from prod where slug = 'celeste-huggie-hoops'), 'MJ-ER-002-15', '15 mm Pair', 139000, 4, array['/images/earring-hoop.jpg']),
  ((select id from prod where slug = 'vermeil-sculpted-studs'), 'MJ-ER-003-PR', 'Pair — Classic', 115000, 11, array['/images/earring-stud.jpg']),

  ((select id from prod where slug = 'sovereign-medallion-necklace'), 'MJ-NK-001-45', '45 cm Chain', 295000, 4, array['/images/necklace-medallion.jpg']),
  ((select id from prod where slug = 'sovereign-medallion-necklace'), 'MJ-NK-001-50', '50 cm Chain', 315000, 1, array['/images/necklace-medallion.jpg']),
  ((select id from prod where slug = 'lumina-pendant-chain'), 'MJ-NK-002-42', '42 cm Chain', 225000, 7, array['/images/necklace-pendant.jpg']),
  ((select id from prod where slug = 'lumina-pendant-chain'), 'MJ-NK-002-48', '48 cm Chain', 239000, 3, array['/images/necklace-pendant.jpg']),
  ((select id from prod where slug = 'obsidian-lariat-necklace'), 'MJ-NK-003-55', 'Adjustable 45–55 cm', 279000, 5, array['/images/necklace-lariat.jpg'])
on conflict (sku) do update
  set label = excluded.label,
      price_cents_zar = excluded.price_cents_zar,
      stock_qty = excluded.stock_qty,
      image_urls = excluded.image_urls;
