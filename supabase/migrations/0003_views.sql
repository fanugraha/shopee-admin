create or replace view v_orders with (security_invoker = true) as
with t as (
  select order_id, sum(line_total)::int as gross, sum(qty)::int as items
  from order_items group by order_id
)
select o.*,
  coalesce(t.gross, 0) as gross,
  coalesce(t.items, 0) as items,
  case when o.status in ('batal','retur')  then 0
       when o.amount_received is not null  then o.amount_received
       when coalesce(t.gross, 0) = 0        then 0
       else t.gross - round(t.gross * o.fee_percent / 100)::int - o.fee_fixed
  end as net_income,
  case
    when o.status <> 'belum_dikirim' then null
    when (now() at time zone 'Asia/Jakarta')::date > o.ship_by then 'terlambat'
    when (now() at time zone 'Asia/Jakarta')::date = o.ship_by then 'kirim_hari_ini'
    else 'kirim_besok'
  end as reminder
from orders o
left join t on t.order_id = o.id;

create or replace view v_monthly_report with (security_invoker = true) as
with s as (
  select date_trunc('month', ordered_at at time zone 'Asia/Jakarta')::date as month,
         sum(items) as items_sold, sum(gross) as gross, sum(net_income) as net_income
  from v_orders where status not in ('batal','retur') group by 1
), e as (
  select date_trunc('month', spent_on)::date as month, sum(amount) as expenses
  from expenses group by 1
)
select coalesce(s.month, e.month)           as month,
       coalesce(s.items_sold, 0)             as items_sold,
       coalesce(s.gross, 0)                  as gross,
       coalesce(s.net_income, 0)             as net_income,
       coalesce(e.expenses, 0)               as expenses,
       coalesce(s.net_income, 0) - coalesce(e.expenses, 0) as profit
from s full join e on e.month = s.month;

create or replace view v_product_sales with (security_invoker = true) as
select date_trunc('month', o.ordered_at at time zone 'Asia/Jakarta')::date as month,
       i.product_name, sum(i.qty) as qty, sum(i.line_total) as gross
from order_items i join orders o on o.id = i.order_id
where o.status not in ('batal','retur')
group by 1, 2;
