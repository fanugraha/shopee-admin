create or replace function compute_ship_by(p_ordered_at timestamptz)
returns date language plpgsql stable security definer set search_path = public as $$
declare
  s settings%rowtype;
  local_ts timestamp := p_ordered_at at time zone 'Asia/Jakarta';
  d date;
begin
  select * into s from settings where id = 1;
  d := local_ts::date + case when local_ts::time >= s.cutoff_time then 1 else 0 end;
  while exists (select 1 from holidays where day = d)
        or (extract(dow from d) = 0 and not s.ship_on_sunday) loop
    d := d + 1;
  end loop;
  return d;
end $$;

create or replace function orders_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare s settings%rowtype;
begin
  select * into s from settings where id = 1;
  if tg_op = 'INSERT' then
    new.fee_percent := coalesce(new.fee_percent, s.fee_percent);
    new.fee_fixed   := coalesce(new.fee_fixed,   s.fee_fixed);
    new.created_by  := coalesce(new.created_by,  auth.uid());
    new.ship_by     := compute_ship_by(new.ordered_at);
  else
    if new.ordered_at is distinct from old.ordered_at then
      new.ship_by := compute_ship_by(new.ordered_at);
    end if;
    if new.status is distinct from old.status then
      if new.status = 'dikirim'  and new.shipped_at   is null then new.shipped_at   := now(); end if;
      if new.status = 'terantar' and new.delivered_at is null then new.delivered_at := now(); end if;
      insert into order_status_logs (order_id, from_status, to_status, changed_by)
      values (new.id, old.status, new.status, auth.uid());
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger orders_before_write
before insert or update on orders
for each row execute function orders_before_write();

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(coalesce(new.email, 'admin'), '@', 1)),
    case when exists (select 1 from profiles) then 'admin'::user_role else 'pemilik'::user_role end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();
