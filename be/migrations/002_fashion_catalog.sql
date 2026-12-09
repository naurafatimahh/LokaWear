-- Replace demo and missing product photos with relevant fashion photography.
UPDATE products
SET image = CASE product_name
  WHEN 'Produk Diubah oleh Brand A' THEN 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80'
  WHEN 'Oversized T-Shirt V2' THEN 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80'
  WHEN 'Forest Outer' THEN 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  WHEN 'Skirt Tenun Songket' THEN 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  WHEN 'Tee Jakarta Nights' THEN 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80'
  WHEN 'Linen Blazer' THEN 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  WHEN 'Oversized Shirt' THEN 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80'
  WHEN 'Rainy Season Denim' THEN 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80'
  WHEN 'Wide-Leg Pants' THEN 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80'
  WHEN 'Rok Midi Senja' THEN 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  WHEN 'Jaket Tenun Pesisir' THEN 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  WHEN 'Dress Tenun Laut' THEN 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  ELSE image
END
WHERE product_name IN (
  'Produk Diubah oleh Brand A',
  'Oversized T-Shirt V2',
  'Forest Outer',
  'Skirt Tenun Songket',
  'Tee Jakarta Nights',
  'Linen Blazer',
  'Oversized Shirt',
  'Rainy Season Denim',
  'Wide-Leg Pants',
  'Rok Midi Senja',
  'Jaket Tenun Pesisir',
  'Dress Tenun Laut'
)
AND (
  image IS NULL
  OR image NOT LIKE 'http%'
  OR image LIKE 'https://picsum.photos/%'
);

-- Add one sample of each fashion category for each existing demo brand.
INSERT INTO products (brand_id, product_name, description, price, image, status)
SELECT
  b.brand_id,
  catalog.product_name,
  catalog.description,
  catalog.price,
  catalog.image,
  'available'
FROM brands b
JOIN (
  SELECT
    'OrangSukses Studio' AS brand_name,
    'Oversized Boxy Tee' AS product_name,
    'Kaos katun premium dengan potongan boxy yang nyaman untuk gaya sehari-hari.' AS description,
    159000 AS price,
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80' AS image
  UNION ALL SELECT
    'OrangSukses Studio',
    'Celana Wide-Leg Urban',
    'Celana wide-leg berpotongan santai dengan siluet modern.',
    289000,
    'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80'
  UNION ALL SELECT
    'OrangSukses Studio',
    'Retro Court Sneakers',
    'Sneakers bergaya retro dengan warna kontras untuk tampilan kasual.',
    459000,
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80'
  UNION ALL SELECT
    'OrangSukses Studio',
    'Mini Shoulder Bag',
    'Tas bahu mini yang ringkas untuk melengkapi gaya harian.',
    229000,
    'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80'
  UNION ALL SELECT
    'OrangRajin Studio',
    'Kemeja Linen Santai',
    'Kemeja linen ringan dengan potongan rileks dan mudah dipadukan.',
    279000,
    'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80'
  UNION ALL SELECT
    'OrangRajin Studio',
    'Straight-Fit Denim',
    'Celana denim straight-fit dengan warna washed klasik.',
    329000,
    'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80'
  UNION ALL SELECT
    'OrangRajin Studio',
    'Everyday Low-Top Sneakers',
    'Sneakers low-top serbaguna untuk dipakai sepanjang hari.',
    499000,
    'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=800&q=80'
  UNION ALL SELECT
    'OrangRajin Studio',
    'Sunglasses Frame Minimal',
    'Kacamata bergaya minimal dengan frame ringan.',
    119000,
    'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80'
) AS catalog ON catalog.brand_name = b.brand_name
WHERE NOT EXISTS (
  SELECT 1
  FROM products existing
  WHERE existing.brand_id = b.brand_id
    AND existing.product_name = catalog.product_name
);

UPDATE products p
JOIN brands b ON b.brand_id = p.brand_id
SET p.status = 'restock'
WHERE b.brand_name = 'OrangRajin Studio'
  AND p.product_name = 'Everyday Low-Top Sneakers'
  AND p.status = 'available';
