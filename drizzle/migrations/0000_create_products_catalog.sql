create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Emails that become admin when their account is created. No API access.
create table public.admin_emails (
  email text primary key
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;
insert into public.admin_emails (email) values ('srivallitextiles958@gmail.com');

create or replace function public.assign_admin_role()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from public.admin_emails where email = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.assign_admin_role() from public, anon, authenticated;
create trigger on_auth_user_created_assign_admin
  after insert on auth.users
  for each row execute function public.assign_admin_role();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Sarees', 'Shirting', 'Clothing')),
  description text not null default '',
  price integer not null check (price >= 0),
  in_stock boolean not null default true,
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category);
create index products_created_at_idx on public.products (created_at desc);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Anyone can view products" on public.products
  for select to anon, authenticated using (true);
create policy "Admins can add products" on public.products
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update products" on public.products
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete products" on public.products
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create policy "Anyone can view product images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Admins can upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));

insert into public.products (name, category, description, price, in_stock, image_path, created_at) values
  ('Kanchipuram Pure Silk Saree', 'Sarees', 'Handwoven pure silk in deep maroon with a gold zari temple border. 6.3 m including contrast blouse piece.', 12500, true, 'samples/kanchipuram-silk-saree.jpg', now() - interval '5 minutes'),
  ('Mangalagiri Cotton Handloom Saree', 'Sarees', 'Soft handloom cotton in mustard with a green and zari Nizam border. 5.5 m saree with 0.8 m running blouse piece.', 1850, true, 'samples/cotton-handloom-saree.jpg', now() - interval '4 minutes'),
  ('Premium Cotton Shirting Piece', 'Shirting', '100% combed cotton, fine 2/100s plain weave. 2.25 m cut piece, 58 inch width, suits formal shirts.', 950, true, 'samples/cotton-shirting.jpg', now() - interval '3 minutes'),
  ('Linen Blend Check Shirting', 'Shirting', 'Breathable linen-cotton blend in navy and white checks. 2.25 m cut piece, 58 inch width.', 1450, false, 'samples/linen-check-shirting.jpg', now() - interval '2 minutes'),
  ('Block Print Cotton Kurta Set', 'Clothing', 'Ready-to-wear teal cotton kurta with hand block print, matching pants and mul cotton dupatta. Sizes M to XXL.', 2450, true, 'samples/cotton-kurta-set.jpg', now() - interval '1 minute'),
  ('Cotton Dhoti & Angavastram Set', 'Clothing', 'Pure cotton white dhoti with slim gold zari border and matching angavastram. 3.6 m dhoti, festive and pooja wear.', 1250, true, 'samples/cotton-dhoti-set.jpg', now());