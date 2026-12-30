create type order_status as enum ('belum_dikirim','dikirim','terantar','batal','retur');
create type user_role    as enum ('pemilik','admin');

create table profiles (
  id         uuid primary key references auth.users on delete cascade,
  full_name  text not null,
  role       user_role not null default 'admin',
  created_at timestamptz not null default now()
);

create table settings (
  id             int primary key default 1 check (id = 1),
  store_name     text not null default 'Kunyah Yuk!',
  fee_percent    numeric(5,2) not null default 23.00,
  fee_fixed      int not null default 1250,
  cutoff_time    time not null default '14:00',
  ship_on_sunday boolean not null default true,
  updated_at     timestamptz not null default now()
);

create table holidays (
  day  date primary key,
  name text not null
);

create table products (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  price      int  not null check (price >= 0),
  hpp        int  check (hpp >= 0),
  is_active  boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table orders (
  id              uuid primary key default gen_random_uuid(),
  shopee_order_no text unique,
  customer_name   text not null,
  tracking_no     text,
  ordered_at      timestamptz not null default now(),
  ship_by         date not null,
  status          order_status not null default 'belum_dikirim',
  fee_percent     numeric(5,2) not null,
  fee_fixed       int not null,
  amount_received int,
  note            text,
  shipped_at      timestamptz,
  delivered_at    timestamptz,
  created_by      uuid references profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index orders_status_ship_by_idx on orders (status, ship_by);
create index orders_ordered_at_idx     on orders (ordered_at);

create table order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id) on delete cascade,
  product_id   uuid references products(id),
  product_name text not null,
  qty          int  not null default 1 check (qty > 0),
  unit_price   int  not null check (unit_price >= 0),
  line_total   int  generated always as (qty * unit_price) stored
);
create index order_items_order_id_idx on order_items (order_id);

create table expense_categories (
  id   serial primary key,
  name text not null unique
);

create table expenses (
  id          uuid primary key default gen_random_uuid(),
  spent_on    date not null default ((now() at time zone 'Asia/Jakarta')::date),
  item        text not null,
  category_id int  not null references expense_categories(id),
  amount      int  not null check (amount > 0),
  note        text,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now()
);

create table order_status_logs (
  id          bigserial primary key,
  order_id    uuid not null references orders(id) on delete cascade,
  from_status order_status,
  to_status   order_status not null,
  changed_by  uuid references profiles(id),
  changed_at  timestamptz not null default now()
);
