-- Ejecutar en Supabase > SQL Editor. Requiere usuarios en Authentication.
create table if not exists public.products (
  id uuid primary key,
  sku text not null unique,
  name text not null,
  category text not null,
  price numeric(12,2) not null check (price >= 0),
  cost numeric(12,2) not null check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key,
  items jsonb not null,
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  tax_rate numeric(6,4) not null,
  tax numeric(12,2) not null,
  total numeric(12,2) not null,
  payment_method text not null check (payment_method in ('cash','card','transfer')),
  amount_received numeric(12,2) not null,
  change numeric(12,2) not null,
  created_at timestamptz not null,
  user_id uuid not null default auth.uid() references auth.users(id)
);

create index if not exists sales_created_at_idx on public.sales (created_at desc);

-- Descuenta stock una sola vez por venta; el cliente ignora reintentos con el mismo id.
create or replace function public.apply_sale_stock() returns trigger
language plpgsql as $$
declare item jsonb;
begin
  for item in select * from jsonb_array_elements(new.items) loop
    update public.products
       set stock = greatest(stock - (item->>'quantity')::int, 0), updated_at = now()
     where id = (item->>'productId')::uuid;
  end loop;
  return new;
end $$;

drop trigger if exists sales_apply_stock on public.sales;
create trigger sales_apply_stock after insert on public.sales
  for each row execute function public.apply_sale_stock();

alter table public.products enable row level security;
alter table public.sales enable row level security;

-- Aislamiento por cuenta: cada usuario solo ve y modifica sus propios datos.
alter table public.products add column if not exists user_id uuid default auth.uid() references auth.users(id);
alter table public.products drop constraint if exists products_sku_key;
create unique index if not exists products_user_sku_idx on public.products (user_id, sku);
-- Filas antiguas sin dueño quedan ocultas; asígnalas con:
--   update public.products set user_id = '<uuid del usuario>' where user_id is null;

drop policy if exists "products_authenticated_all" on public.products;
drop policy if exists "products_owner_all" on public.products;
create policy "products_owner_all" on public.products
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "sales_authenticated_select" on public.sales;
drop policy if exists "sales_owner_select" on public.sales;
create policy "sales_owner_select" on public.sales
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "sales_authenticated_insert" on public.sales;
drop policy if exists "sales_owner_insert" on public.sales;
create policy "sales_owner_insert" on public.sales
  for insert to authenticated with check (user_id = auth.uid());

-- Sin estos permisos PostgREST responde "permission denied for table".
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert on public.sales to authenticated;
