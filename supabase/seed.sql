insert into settings (id) values (1) on conflict (id) do nothing;

insert into products (name, price, sort_order) values
  ('Usus 100 gr', 14900, 1),
  ('Usus 250 gr', 24500, 2),
  ('Usus 500 gr', 39800, 3),
  ('Usus 1 kg', 69500, 4),
  ('Usus B1G1 500+500', 69500, 5),
  ('Makaroni 500 gr', 23900, 6),
  ('Basreng 250 gr', 18900, 7),
  ('Paket Usus + Makaroni', 36900, 8)
on conflict (name) do nothing;

insert into expense_categories (name) values
  ('Bahan baku'),
  ('Minyak & gas'),
  ('Kemasan'),
  ('Iklan (Shopee + Facebook)'),
  ('Lainnya')
on conflict (name) do nothing;
