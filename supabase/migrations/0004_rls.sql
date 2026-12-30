create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid());
$$;

create or replace function is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'pemilik');
$$;

alter table profiles enable row level security;
create policy profiles_read  on profiles for select using (is_staff());
create policy profiles_write on profiles for all using (is_owner()) with check (is_owner());

alter table settings enable row level security;
create policy settings_read  on settings for select using (is_staff());
create policy settings_write on settings for all using (is_owner()) with check (is_owner());

alter table holidays enable row level security;
create policy holidays_read  on holidays for select using (is_staff());
create policy holidays_write on holidays for all using (is_owner()) with check (is_owner());

alter table products enable row level security;
create policy products_read  on products for select using (is_staff());
create policy products_write on products for all using (is_owner()) with check (is_owner());

alter table orders enable row level security;
create policy orders_read   on orders for select using (is_staff());
create policy orders_insert on orders for insert with check (is_staff());
create policy orders_update on orders for update using (is_staff());
create policy orders_delete on orders for delete using (is_owner());

alter table order_items enable row level security;
create policy order_items_read   on order_items for select using (is_staff());
create policy order_items_insert on order_items for insert with check (is_staff());
create policy order_items_update on order_items for update using (is_staff());
create policy order_items_delete on order_items for delete using (is_owner());

alter table expense_categories enable row level security;
create policy expense_categories_all on expense_categories for all using (is_owner()) with check (is_owner());

alter table expenses enable row level security;
create policy expenses_all on expenses for all using (is_owner()) with check (is_owner());

alter table order_status_logs enable row level security;
create policy order_status_logs_read on order_status_logs for select using (is_staff());
