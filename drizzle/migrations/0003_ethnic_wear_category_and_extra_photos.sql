ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
UPDATE public.products SET category = 'Dhotis, Kurtas & Ethnic Wear' WHERE category = 'Dress and Others';
ALTER TABLE public.products ADD CONSTRAINT products_category_check
  CHECK (category IN ('Sarees', 'Suiting and Shirting', 'Dhotis, Kurtas & Ethnic Wear'));
ALTER TABLE public.products ADD COLUMN extra_image_paths text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD CONSTRAINT products_extra_images_max CHECK (cardinality(extra_image_paths) <= 4);