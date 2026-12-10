drop policy "Anyone can view product images" on storage.objects;
create policy "Admins can view product images" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));