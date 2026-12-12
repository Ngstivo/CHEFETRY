create table admins(id uuid primary key references auth.users);
create table settings(id boolean primary key default true check(id),bps int not null check(bps between 0 and 10000),include_extras boolean not null);
insert into settings values(true,1500,false);
create table categories(name text primary key, position int, enabled boolean default true);
insert into categories(name,position) select name,n from unnest(array['Private dining','Tasting menus','Birthdays','Dinner parties','Romantic dinners','Corporate events','Weddings','Seasonal dining']) with ordinality t(name,n);
create table restaurants(id uuid primary key default gen_random_uuid(),owner uuid unique not null references auth.users,name text not null,city text not null,cuisine text,description text,chef text,bio text,status text default 'submitted',business text,account text unique);
create table experiences(id uuid primary key default gen_random_uuid(),restaurant uuid references restaurants not null,title text not null,category text references categories,menu text,policy text,capacity int check(capacity>0),price bigint check(price>=0),currency text check(currency in ('PLN','EUR')),per_guest boolean,instant boolean,extras jsonb,published boolean default true);
create table slots(id uuid primary key default gen_random_uuid(),experience uuid references experiences not null,restaurant uuid references restaurants not null,starts timestamptz not null,ends timestamptz not null,check(ends>starts),unique(restaurant,starts));
create table bookings(id uuid primary key default gen_random_uuid(),customer uuid not null references auth.users,restaurant uuid references restaurants not null,slot uuid references slots not null,guests int not null,address text not null,allergies text,diet text,terms jsonb not null,amount bigint not null check(amount between 0 and 9007199254740991),base bigint not null,currency text not null,bps int not null,state text not null,expires timestamptz,payment text unique,refunded bigint default 0,staff uuid references auth.users,attempt uuid,checkout_url text,created timestamptz default now());
create unique index reserved on bookings(slot) where state not in ('cancelled','rejected','expired','refunded','partially refunded');
create table events(id bigint generated always as identity primary key,actor uuid,action text,subject uuid,detail jsonb,created timestamptz default now());
create table ledger(id bigint generated always as identity primary key,booking uuid references bookings,kind text,amount bigint,currency text,ref text unique,created timestamptz default now());
create table receipts(id text primary key,created timestamptz default now());
create table messages(id uuid primary key default gen_random_uuid(),booking uuid references bookings,author uuid,body text,created timestamptz default now());
create table reviews(booking uuid primary key references bookings,experience uuid references experiences,rating int check(rating between 1 and 5),body text,visible boolean default false);
create table favourites(customer uuid references auth.users,experience uuid references experiences,primary key(customer,experience));
create table profiles(id uuid primary key references auth.users,name text,phone text,preferences text,request text);
create index by_customer on bookings(customer);
create index by_provider on bookings(restaurant);
create index by_booking on messages(booking);

do $$ declare t text; begin
foreach t in array array['admins','settings','categories','restaurants','experiences','slots','bookings','events','ledger','receipts','messages','reviews','favourites','profiles'] loop
execute format('alter table %I enable row level security',t);
execute format('revoke all on %I from public,anon,authenticated',t);
execute format('grant select on %I to authenticated',t);
end loop; end $$;
grant select on categories,experiences,slots to anon;
create function is_admin() returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select from admins where id=auth.uid()) $$;
create function manages(r uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select is_admin() or exists(select from restaurants where id=r and owner=auth.uid()) $$;
create policy self on admins for select using(id=auth.uid());
create policy config on settings for select using(true);
create policy catalog on categories for select using(enabled or is_admin());
create policy private on restaurants for select using(manages(id));
create policy owner on experiences for select using(manages(restaurant));
create policy schedule on slots for select using(manages(restaurant));
create policy parties on bookings for select using(customer=auth.uid() or manages(restaurant));
create policy audit on events for select using(is_admin());
create policy financial on ledger for select using(exists(select from bookings where id=booking and manages(restaurant)));
create policy thread on messages for select using(exists(select from bookings where id=booking));
create policy moderation on reviews for select using(is_admin() or exists(select from bookings where id=booking));
create policy personal on favourites for select using(customer=auth.uid());
create policy account on profiles for select using(id=auth.uid() or is_admin());
create view directory as select id,name,city,cuisine,description,chef,bio from restaurants where status='approved';
create view listings as select e.*,d.name,d.city,d.cuisine,d.chef from experiences e join directory d on d.id=e.restaurant join categories c on c.name=e.category where c.enabled and e.published;
create view openings as select s.* from slots s join listings l on l.id=s.experience where starts>now() and not exists(select from bookings where slot=s.id and state not in ('cancelled','rejected','expired','refunded','partially refunded'));
create view feedback as select experience,rating,body from reviews where visible;
grant select on directory,listings,openings,feedback to anon,authenticated;
create view assignments as select b.id,b.state,b.address,b.diet,b.allergies,b.guests,b.terms->>'menu' as menu,s.starts,s.ends from bookings b join slots s on s.id=b.slot where b.staff=auth.uid() and b.state in ('confirmed','preparation','in progress');
grant select on assignments to authenticated;

create function act(u uuid, op text, target uuid, p jsonb) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
admin boolean:=exists(select from admins where id=u);
r restaurants;
e experiences;
s slots;
b bookings;
cfg settings;
n int;
extra bigint;
fee bigint;
provider boolean;
buyer boolean;
next_state text;
begin
if u is null then raise exception 'authentication required'; end if;
select * into r from restaurants where owner=u;
select * into cfg from settings;
if op='apply' then
insert into restaurants(owner,name,city,cuisine,description,chef,bio,business) values(u,p->>'name',p->>'city',p->>'cuisine',p->>'description',p->>'chef',p->>'bio',p->>'business') returning id into target;
elsif op='profile' then
insert into profiles values(u,p->>'name',p->>'phone',p->>'preferences',p->>'request') on conflict(id) do update set name=excluded.name,phone=excluded.phone,preferences=excluded.preferences,request=excluded.request;
elsif op='save' then
delete from favourites where customer=u and experience=target;
if not found then insert into favourites values(u,target); end if;
elsif op='verify' and admin then
update restaurants set status=p->>'status' where id=target and owner<>u;
elsif op='commission' and admin then
update settings set bps=(p->>'bps')::int,include_extras=p?'include';
elsif op='category' and admin then
insert into categories values(p->>'name',(p->>'position')::int,p?'enabled') on conflict(name) do update set position=excluded.position,enabled=excluded.enabled;
elsif op='moderate' and admin then
update reviews set visible=not visible where booking=target;
elsif op='publish' and r.status='approved' then
insert into experiences(restaurant,title,category,menu,policy,capacity,price,currency,per_guest,instant,extras) values(r.id,p->>'title',p->>'category',p->>'menu',p->>'policy',(p->>'capacity')::int,(p->>'price')::bigint,p->>'currency',p?'per',p?'instant',p->'extras') returning id into target;
elsif op='toggle' and r.status='approved' then
update experiences set published=not published where id=target and restaurant=r.id;
elsif op='slot' and r.status='approved' then
perform 1 from restaurants where id=r.id for update;
s.starts:=(p->>'starts')::timestamp at time zone 'Europe/Warsaw';
s.ends:=s.starts+make_interval(mins=>(p->>'duration')::int);
if s.starts<=now() or exists(select from slots where restaurant=r.id and starts<s.ends and ends>s.starts) then raise exception 'conflict';end if;
insert into slots(restaurant,experience,starts,ends) select r.id,id,s.starts,s.ends from experiences where id=target and restaurant=r.id;
elsif op='book' then
select * into strict s from slots where id=target and starts>now() for update;
select * into strict e from experiences where id=s.experience and published;
if not exists(select from listings where id=e.id) or exists(select from restaurants where id=e.restaurant and owner=u) then raise exception 'unavailable';end if;
n:=(p->>'guests')::int;
if n not between 1 and e.capacity then raise exception 'capacity'; end if;
select coalesce(sum((item->>'price')::bigint),0) into extra from jsonb_array_elements(e.extras) with ordinality t(item,i) where (p->'selected')?i::text;
b.base:=e.price*(case when e.per_guest then n else 1 end);
insert into bookings(customer,restaurant,slot,guests,address,allergies,diet,terms,amount,base,currency,bps,state)
values(u,e.restaurant,s.id,n,p->>'address',p->>'allergies',p->>'diet',to_jsonb(e)||jsonb_build_object('selected',p->'selected','include',cfg.include_extras,'starts',s.starts,'ends',s.ends),b.base+extra,b.base+case when cfg.include_extras then extra else 0 end,e.currency,cfg.bps,case when e.instant and not(p?'custom') then 'awaiting payment' else 'requested' end) returning id into target;
else
select * into strict b from bookings where id=target for update;
select * into strict s from slots where id=b.slot;
provider:=coalesce(r.id=b.restaurant and r.status='approved',false);
buyer:=b.customer=u;
next_state:=b.state;
if op='message' and (buyer or provider) then
insert into messages(booking,author,body) values(target,u,p->>'body');
elsif op='quote' and provider and b.state in ('requested','quoted') and s.starts>now() then
next_state:='quoted';
update bookings set amount=(p->>'price')::bigint,base=(p->>'price')::bigint,terms=terms||jsonb_build_object('offer',p->>'offer'),expires=least(s.starts,now()+interval '48 hours') where id=target;
elsif op='accept' and buyer and b.state='quoted' and b.expires>now() and b.amount=(p->>'amount')::bigint and b.terms->>'offer'=p->>'offer' then next_state:='awaiting payment';
elsif op='decline' and (provider or buyer) and b.state in ('requested','quoted','awaiting payment') then next_state:='cancelled';
elsif op='pay' and buyer and b.state='awaiting payment' and s.starts>now() and exists(select from restaurants where id=b.restaurant and status='approved' and account is not null) then next_state:='processing';update bookings set attempt=(p->>'attempt')::uuid,checkout_url=null where id=target;
elsif op='assign' and provider and b.state='confirmed' then
update bookings set staff=(p->>'staff')::uuid where id=target;
elsif op='prepare' and (provider or b.staff=u) and b.state='confirmed' then next_state:='preparation';
elsif op='start' and (provider or b.staff=u) and b.state='preparation' and now()>=s.starts then next_state:='in progress';
elsif op='complete' and provider and b.state='in progress' and now()>=s.ends then
next_state:='completed';
fee:=round(b.base::numeric*b.bps/10000);
insert into ledger(booking,kind,amount,currency,ref) values(target,'commission',fee,b.currency,target||':fee'),(target,'proceeds',b.amount-fee,b.currency,target||':net');
elsif op='cancel' and (buyer or provider) and b.state in ('confirmed','preparation') then next_state:='cancellation requested';
elsif op='review' and buyer and b.state='completed' then
insert into reviews(booking,experience,rating,body) values(target,s.experience,(p->>'rating')::int,p->>'body');
else raise exception 'invalid action';end if;
update bookings set state=next_state where id=target;
end if;
insert into events(actor,action,subject,detail) values(u,op,target,case when op in ('commission','verify','category','quote','assign') then p else jsonb_build_object('from',b.state,'to',next_state) end);
end $$;
revoke all on function act from public,anon,authenticated;
grant execute on function act to service_role;

create function settle(event_id text,target uuid,kind text,intent text,cents bigint,iso text,attempt_id uuid default null) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare b bookings;begin
insert into receipts values(event_id,now()) on conflict do nothing;
if not found then return;end if;
select * into strict b from bookings where id=target for update;
if b.attempt is distinct from attempt_id then if kind='paid' then raise exception 'old payment';end if;return;end if;
if iso<>lower(b.currency) or cents<>b.amount then raise exception 'payment mismatch'; end if;
if b.payment=intent then return; end if;
if b.state<>'processing' then raise exception 'reconcile';end if;
if kind='paid' then
insert into ledger(booking,kind,amount,currency,ref) values(target,'payment',cents,b.currency,intent);
update bookings set state='confirmed',payment=intent where id=target;
else
update bookings set state='awaiting payment' where id=target;
end if;
insert into events(action,subject,detail) values(kind,target,jsonb_build_object('event',event_id));
end $$;
revoke all on function settle from public,anon,authenticated;
grant execute on function settle to service_role;
create table disbursements(id uuid primary key default gen_random_uuid(),booking uuid unique not null references bookings,kind text check(kind in ('refund','transfer')),amount bigint not null check(amount>0),currency text not null,provider_ref text unique,created timestamptz default now(),status text default 'pending');
alter table disbursements enable row level security;
revoke all on disbursements from public,anon,authenticated;
grant select on disbursements to authenticated;
create policy oversight on disbursements for select using(is_admin() or exists(select from bookings where id=booking and manages(restaurant)));
create function authorize_outflow(u uuid,target uuid,operation text,cents bigint) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare b bookings;job uuid; begin
if not exists(select from admins where id=u) then raise exception 'forbidden';end if;
select * into strict b from bookings where id=target for update;
if operation='refund' and b.state='cancellation requested' and cents<=b.amount then
update bookings set state='refund pending' where id=target;
elsif operation='transfer' and b.state='completed' then
select amount into strict cents from ledger where booking=target and kind='proceeds';
else raise exception 'invalid operation';end if;
insert into disbursements(booking,kind,amount,currency) values(target,operation,cents,b.currency) returning id into job;
insert into events(actor,action,subject,detail) values(u,operation,target,jsonb_build_object('job',job,'amount',cents));
return job; end $$;
create function record_outflow(job uuid,reference text,cents bigint,iso text,operation text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare d disbursements;begin
select * into strict d from disbursements where id=job and amount=cents and lower(currency)=iso and kind=operation for update;
if d.provider_ref=reference then return;end if;
if d.provider_ref is not null then raise exception 'duplicate';end if;
update disbursements set status='succeeded',provider_ref=reference where id=job;
insert into ledger(booking,kind,amount,currency,ref) values(d.booking,d.kind,cents,d.currency,reference);
if operation='refund' then
update bookings set refunded=cents,state=case when amount=cents then 'refunded' else 'partially refunded' end where id=d.booking;
end if;
insert into events(action,subject,detail) values(operation||' succeeded',d.booking,jsonb_build_object('reference',reference));
end $$;
revoke all on function authorize_outflow,record_outflow from public,anon,authenticated;
grant execute on function authorize_outflow,record_outflow to service_role;

