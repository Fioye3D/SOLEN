create schema if not exists store_private;
create table store_private.operators(email text primary key);
revoke all on schema store_private from public,anon,authenticated;
create function public.store_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from auth.users u join store_private.operators a on a.email=lower(u.email)
 where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null)
$$;
revoke all on function public.store_admin() from public,anon;
grant execute on function public.store_admin() to authenticated;
create table public.shoppers(id uuid primary key references auth.users on delete cascade, name text not null default '' check(length(name)<=80), joined timestamptz default now());
create table public.shopping(id uuid primary key references auth.users on delete cascade, bag jsonb default '[]', wish jsonb default '[]', addresses text[] default '{}', check(jsonb_typeof(bag)='array' and jsonb_typeof(wish)='array' and pg_column_size(bag)<64000 and pg_column_size(wish)<8000));
create table public.inventory(id int primary key references public.products, stock int check(stock>=0), collection text default '' check(length(collection)<=60));
insert into public.inventory(id) select id from public.products;
create table public.demo_orders(id uuid primary key default gen_random_uuid(), customer uuid not null references auth.users on delete cascade, placed timestamptz default now(), lines jsonb not null, usd numeric not null, status text not null default 'Placed' check(status in ('Placed','Preparing','Dispatched','Delivered','Cancelled')), tracking text default '' check(length(tracking)<=100));
create index demo_customer on public.demo_orders(customer);
alter table public.shoppers enable row level security;
alter table public.shopping enable row level security;
alter table public.inventory enable row level security;
alter table public.demo_orders enable row level security;
revoke all on public.shoppers,public.shopping,public.inventory,public.demo_orders from anon,authenticated,public;
grant select on public.inventory to anon,authenticated;
grant select on public.shoppers,public.shopping,public.demo_orders to authenticated;
grant insert(id,name),update(name) on public.shoppers to authenticated;
grant insert,update on public.shopping to authenticated;
grant update(stock,collection) on public.inventory to authenticated;
grant update(status,tracking) on public.demo_orders to authenticated;
grant update(name,brand,price) on public.products to authenticated;
grant insert(name,published),update(published) on public.brands to authenticated;
create policy personal on public.shopping for all to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy own_name on public.shoppers for all to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy directory on public.shoppers for select to authenticated using((select public.store_admin()));
create policy browse on public.inventory for select to anon,authenticated using(true);
create policy history on public.demo_orders for select to authenticated using(customer=(select auth.uid()) or (select public.store_admin()));
create policy manage on public.demo_orders for update to authenticated using((select public.store_admin()));
create policy manage on public.inventory for update to authenticated using((select public.store_admin()));
create policy manage on public.products for update to authenticated using((select public.store_admin()));
create policy manage on public.brands for all to authenticated using((select public.store_admin())) with check((select public.store_admin()));
create function public.place_demo(items jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare receipt uuid; summary jsonb; amount numeric;
begin
 if auth.uid() is null or jsonb_array_length(items) not between 1 and 100 then raise exception 'Invalid bag'; end if;
 with quantities as (select id,sum(q) qty from jsonb_to_recordset(items) as x(id int,q int) group by id)
 select jsonb_agg(jsonb_build_object('name',p.name,'id',p.id,'q',x.q,'size',left(x.size,30),'color',left(x.color,50),'price',p.price)),sum(x.q*p.price)
 into summary,amount from jsonb_to_recordset(items) as x(id int,q int,size text,color text)
 join public.products p on p.id=x.id join public.inventory i on i.id=p.id join quantities t on t.id=x.id
 where p.published and x.q between 1 and 99 and (i.stock is null or t.qty<=i.stock);
 if summary is null or jsonb_array_length(summary)<>jsonb_array_length(items) then raise exception 'Check quantities and stock'; end if;
 insert into public.demo_orders(customer,lines,usd) values(auth.uid(),summary,amount) returning id into receipt;
 return receipt;
end $$;
revoke all on function public.place_demo(jsonb) from public,anon;
grant execute on function public.place_demo(jsonb) to authenticated;
