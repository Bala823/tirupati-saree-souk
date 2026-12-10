ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
UPDATE public.products SET category = 'Suiting and Shirting' WHERE category = 'Shirting';
UPDATE public.products SET category = 'Dress and Others' WHERE category = 'Clothing';
ALTER TABLE public.products ADD CONSTRAINT products_category_check CHECK (category IN ('Sarees', 'Suiting and Shirting', 'Dress and Others'));