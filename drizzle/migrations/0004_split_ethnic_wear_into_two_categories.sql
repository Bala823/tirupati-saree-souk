ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
UPDATE public.products SET category = 'Dhotis & Kurtas' WHERE category = 'Dhotis, Kurtas & Ethnic Wear';
ALTER TABLE public.products ADD CONSTRAINT products_category_check
  CHECK (category IN ('Sarees', 'Suiting and Shirting', 'Dhotis & Kurtas', 'Dresses'));