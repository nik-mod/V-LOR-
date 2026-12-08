-- VÉLOR collection and journal seed. Mirrors src/commerce/seed.ts.

insert into public.collections (slug, name, chapter, season, intro, description, image_url, image_alt, published) values
  ('the-art-of-contrast', 'The Art of Contrast', '01', 'Autumn / Winter 2026', 'A study in opposites.', 'Sharp shoulders meet fluid lines. Felt takes a clean edge while black wool catches the last of the light. The first chapter follows the line between shadow and silhouette.', '/images/velor-collection-contrast.webp', 'Sculptural black tailoring against vivid vermilion light', true),
  ('after-dark', 'After Dark', '02', 'Autumn / Winter 2026', 'Dressed for the hours between.', 'Black wool absorbs the light, then wine-red satin gives it back. This chapter plays with the surfaces and drape of evening clothes.', '/images/velor-collection-night.webp', 'An evening silhouette in a shadowed architectural setting', true),
  ('form-in-motion', 'Form in Motion', '03', 'Autumn / Winter 2026', 'Structure in a softer register.', 'Bone silk and pale tailoring take their shape from the wearer. Pleats open with the stride and a single fold changes the line of the shoulder.', '/images/velor-collection-motion.webp', 'Pale sculptural clothing moving through a softly lit space', true)
on conflict (slug) do nothing;

insert into public.categories (slug, name) values
  ('outerwear', 'Outerwear'),
  ('accessories', 'Accessories'),
  ('dresses', 'Dresses'),
  ('separates', 'Separates')
on conflict (slug) do nothing;

insert into public.products (collection_id, category_id, slug, name, price_cents, description, material, care, fit, featured, published) values
  ((select id from public.collections where slug = 'the-art-of-contrast'), (select id from public.categories where slug = 'outerwear'), 'sculpture-jacket', 'The Sculpture Jacket', 89000, 'An elongated tuxedo jacket with a firm shoulder, a deep lapel and a clean single-button closure.', '100% virgin wool shell, cupro lining.', 'Dry clean only. Keep on a shaped hanger.', 'Structured, slightly oversized fit. Take your usual size for the intended line.', true, true),
  ((select id from public.collections where slug = 'the-art-of-contrast'), (select id from public.categories where slug = 'accessories'), 'sombra-hat', 'The Sombra Hat', 34500, 'A broad-brimmed hat in dense wool felt, shaped by hand to an asymmetric profile.', '100% wool felt with cotton grosgrain inner band.', 'Brush with a soft felt brush. Store flat and away from moisture.', 'The S/M fits a 55–57 cm circumference. The M/L fits 57–59 cm.', true, true),
  ((select id from public.collections where slug = 'after-dark'), (select id from public.categories where slug = 'outerwear'), 'nocturne-coat', 'The Nocturne Coat', 125000, 'A full-length black wrap coat with a high, generous collar and a self-tie belt.', '90% wool, 10% cashmere shell with cupro lining.', 'Professional dry clean. Air between wears.', 'Relaxed wrap fit. Size down for a closer shoulder.', false, true),
  ((select id from public.collections where slug = 'after-dark'), (select id from public.categories where slug = 'dresses'), 'vermilion-dress', 'The Vermilion Dress', 76000, 'A bias-cut silk satin evening dress in a deep wine shade, with a fluid hem and narrow straps.', '100% silk satin.', 'Dry clean only. Steam on a low setting from the reverse.', 'Slim through the bodice with an easy sweep at the hem. Fits true to size.', true, true),
  ((select id from public.collections where slug = 'form-in-motion'), (select id from public.categories where slug = 'separates'), 'linea-trouser', 'The Linea Trouser', 42000, 'A high-rise trouser cut with double front pleats and a wide, floor-skimming leg.', '96% wool, 4% elastane.', 'Dry clean only. Press through a cloth.', 'Fitted at the waist and loose through the leg. Take your usual waist size.', true, true),
  ((select id from public.collections where slug = 'form-in-motion'), (select id from public.categories where slug = 'separates'), 'fold-top', 'The Fold Top', 38000, 'A sleeveless top in bone silk with a single sculpted fold drawn across the neckline.', '100% silk duchesse.', 'Dry clean only. Store flat.', 'Easy through the body and fitted at the shoulder. Take your usual size.', false, true)
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, color, sort_order) values
  ((select id from public.products where slug = 'sculpture-jacket'), '/images/velor-sculpture-jacket.webp', 'Black deep-V wool blazer with sculptural shoulders', 'Black', 0),
  ((select id from public.products where slug = 'sculpture-jacket'), '/images/velor-detail.webp', 'Close campaign study of black tailored wool', 'Black', 1),
  ((select id from public.products where slug = 'sombra-hat'), '/images/velor-sombra-hat.webp', 'Black felt hat with a broad asymmetric brim', 'Black', 0),
  ((select id from public.products where slug = 'sombra-hat'), '/images/velor-portrait-1120.webp', 'The broad black felt hat as worn in the campaign', 'Black', 1),
  ((select id from public.products where slug = 'nocturne-coat'), '/images/velor-nocturne-coat.webp', 'Long black wrap coat with a stand collar', 'Black', 0),
  ((select id from public.products where slug = 'vermilion-dress'), '/images/velor-vermilion-dress.webp', 'Wine-red floor-length bias-cut satin gown', 'Wine', 0),
  ((select id from public.products where slug = 'linea-trouser'), '/images/velor-linea-trouser.webp', 'Bone-colored tailored wide-leg trousers with a high waist', 'Bone', 0),
  ((select id from public.products where slug = 'fold-top'), '/images/velor-fold-top.webp', 'Warm bone sleeveless silk top with a sculpted neckline', 'Bone', 0)
on conflict (product_id, sort_order) do nothing;

insert into public.product_variants (product_id, id, sku, size, color, stock) values
  ((select id from public.products where slug = 'sculpture-jacket'), '7b197a11-6b30-4e08-8040-000000000101', 'VL-AW26-1-XS', 'XS', 'Black', 3),
  ((select id from public.products where slug = 'sculpture-jacket'), '7b197a11-6b30-4e08-8040-000000000102', 'VL-AW26-1-S', 'S', 'Black', 7),
  ((select id from public.products where slug = 'sculpture-jacket'), '7b197a11-6b30-4e08-8040-000000000103', 'VL-AW26-1-M', 'M', 'Black', 11),
  ((select id from public.products where slug = 'sculpture-jacket'), '7b197a11-6b30-4e08-8040-000000000104', 'VL-AW26-1-L', 'L', 'Black', 6),
  ((select id from public.products where slug = 'sculpture-jacket'), '7b197a11-6b30-4e08-8040-000000000105', 'VL-AW26-1-XL', 'XL', 'Black', 0),
  ((select id from public.products where slug = 'sombra-hat'), '7b197a11-6b30-4e08-8040-000000000201', 'VL-AW26-2-SM', 'S/M', 'Black', 3),
  ((select id from public.products where slug = 'sombra-hat'), '7b197a11-6b30-4e08-8040-000000000202', 'VL-AW26-2-ML', 'M/L', 'Black', 7),
  ((select id from public.products where slug = 'nocturne-coat'), '7b197a11-6b30-4e08-8040-000000000301', 'VL-AW26-3-XS', 'XS', 'Black', 3),
  ((select id from public.products where slug = 'nocturne-coat'), '7b197a11-6b30-4e08-8040-000000000302', 'VL-AW26-3-S', 'S', 'Black', 7),
  ((select id from public.products where slug = 'nocturne-coat'), '7b197a11-6b30-4e08-8040-000000000303', 'VL-AW26-3-M', 'M', 'Black', 11),
  ((select id from public.products where slug = 'nocturne-coat'), '7b197a11-6b30-4e08-8040-000000000304', 'VL-AW26-3-L', 'L', 'Black', 6),
  ((select id from public.products where slug = 'nocturne-coat'), '7b197a11-6b30-4e08-8040-000000000305', 'VL-AW26-3-XL', 'XL', 'Black', 0),
  ((select id from public.products where slug = 'vermilion-dress'), '7b197a11-6b30-4e08-8040-000000000401', 'VL-AW26-4-XS', 'XS', 'Wine', 3),
  ((select id from public.products where slug = 'vermilion-dress'), '7b197a11-6b30-4e08-8040-000000000402', 'VL-AW26-4-S', 'S', 'Wine', 7),
  ((select id from public.products where slug = 'vermilion-dress'), '7b197a11-6b30-4e08-8040-000000000403', 'VL-AW26-4-M', 'M', 'Wine', 11),
  ((select id from public.products where slug = 'vermilion-dress'), '7b197a11-6b30-4e08-8040-000000000404', 'VL-AW26-4-L', 'L', 'Wine', 6),
  ((select id from public.products where slug = 'vermilion-dress'), '7b197a11-6b30-4e08-8040-000000000405', 'VL-AW26-4-XL', 'XL', 'Wine', 0),
  ((select id from public.products where slug = 'linea-trouser'), '7b197a11-6b30-4e08-8040-000000000501', 'VL-AW26-5-XS', 'XS', 'Bone', 3),
  ((select id from public.products where slug = 'linea-trouser'), '7b197a11-6b30-4e08-8040-000000000502', 'VL-AW26-5-S', 'S', 'Bone', 7),
  ((select id from public.products where slug = 'linea-trouser'), '7b197a11-6b30-4e08-8040-000000000503', 'VL-AW26-5-M', 'M', 'Bone', 11),
  ((select id from public.products where slug = 'linea-trouser'), '7b197a11-6b30-4e08-8040-000000000504', 'VL-AW26-5-L', 'L', 'Bone', 6),
  ((select id from public.products where slug = 'linea-trouser'), '7b197a11-6b30-4e08-8040-000000000505', 'VL-AW26-5-XL', 'XL', 'Bone', 0),
  ((select id from public.products where slug = 'fold-top'), '7b197a11-6b30-4e08-8040-000000000601', 'VL-AW26-6-XS', 'XS', 'Bone', 3),
  ((select id from public.products where slug = 'fold-top'), '7b197a11-6b30-4e08-8040-000000000602', 'VL-AW26-6-S', 'S', 'Bone', 7),
  ((select id from public.products where slug = 'fold-top'), '7b197a11-6b30-4e08-8040-000000000603', 'VL-AW26-6-M', 'M', 'Bone', 11),
  ((select id from public.products where slug = 'fold-top'), '7b197a11-6b30-4e08-8040-000000000604', 'VL-AW26-6-L', 'L', 'Bone', 6),
  ((select id from public.products where slug = 'fold-top'), '7b197a11-6b30-4e08-8040-000000000605', 'VL-AW26-6-XL', 'XL', 'Bone', 0)
on conflict (id) do nothing;

insert into public.journal_articles (slug, title, category, excerpt, image_url, image_alt, published_at, published, body) values
  ('on-working-in-black', 'On Working in Black', 'Creative Direction', 'How the campaign lighting separates the surfaces of felt, wool and silk.', '/images/velor-detail.webp', 'Portrait with a sculptural black collar and a slim gold earring', '2026-10-05', true, array['In the studio we kept one lamp facing the clothes. Direct light picks out small differences in surface that disappear when everything is evenly lit. The furthest edge of a collar can almost disappear while the seam beside it remains visible.', 'Matte felt holds the hat in focus as the head turns. The jacket catches a gentler light along its shoulder. A thin gold rim is enough to bring the viewer back to the face.']::text[]),
  ('a-line-through-the-shoulder', 'A Line Through the Shoulder', 'Craftsmanship', 'A studio note on how weight and cut shape the Sculpture Jacket.', '/images/velor-sculpture-jacket.webp', 'The black Sculpture Jacket showing its angled shoulder line', '2026-10-16', true, array['A jacket hangs from a narrow area at the shoulder. Where that point sits determines the line of the lapel, the break at the sleeve and how the whole garment follows the body.', 'We leave a little extra space around the arm so that a firm shoulder can still move. The lapel has enough weight to follow the jacket without collapsing into the chest.']::text[]),
  ('the-hour-after-dusk', 'The Hour After Dusk', 'Collection Notes', 'The colours and fabrics that shaped After Dark.', '/images/velor-collection-night.webp', 'A dark eveningwear silhouette in directional light', '2026-10-23', true, array['The colours in After Dark came out of looking at clothes after sunset. Light falls differently through a door, across the floor or out of the frame. Wine-red silk takes on a nearly black cast until someone walks into the light.', 'We built the chapter around long shapes and simple closures. A wrap coat that can be thrown over a dress was the starting point.']::text[]),
  ('what-clothes-do-in-motion', 'What Clothes Do in Motion', 'Fashion Culture', 'Movement brings a second reading to a garment’s construction.', '/images/velor-collection-motion.webp', 'Pale tailoring caught in motion', '2026-11-02', true, array['A photograph can show the outline of a pair of trousers, but it takes a stride to see what happens to the pleats. We filmed garments at an ordinary walking pace during fittings to learn which lines held.', 'The Fold Top began with a similar observation. We kept a single fold that shifts when the arm lifts, so the fabric can show its weight and direction without additional structure.']::text[])
on conflict (slug) do nothing;
