-- Catalogue, enquiries, rental rules, and legal pages for ART33.

create function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.gallery_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create function public.is_gallery_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.gallery_owners where user_id = auth.uid());
$$;

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.works (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(btrim(title)) > 0),
  year int not null check (year between 1900 and 2100),
  width_cm int not null check (width_cm > 0),
  height_cm int not null check (height_cm > 0),
  buy_cents int not null check (buy_cents >= 0 and buy_cents % 100 = 0),
  rent_monthly_cents int not null check (rent_monthly_cents >= 0 and rent_monthly_cents % 100 = 0),
  status text not null default 'available' check (status in ('available', 'rented', 'sold')),
  returns_on date,
  wall_color text not null default '#e7e4de' check (wall_color ~ '^#[0-9a-fA-F]{6}$'),
  focus_x numeric not null default 50 check (focus_x between 0 and 100),
  focus_y numeric not null default 50 check (focus_y between 0 and 100),
  published boolean not null default false,
  sort_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'rented' or returns_on is null)
);

create table public.work_copy (
  work_id uuid not null references public.works (id) on delete cascade,
  locale text not null check (locale in ('nl', 'en')),
  origin text not null check (char_length(btrim(origin)) > 0),
  medium text not null check (char_length(btrim(medium)) > 0),
  alt text not null check (char_length(btrim(alt)) > 0),
  description text not null check (char_length(btrim(description)) > 0),
  primary key (work_id, locale)
);

create table public.work_images (
  work_id uuid primary key references public.works (id) on delete cascade,
  canvas_path text not null,
  preview_path text not null,
  width_px int not null check (width_px > 0),
  height_px int not null check (height_px > 0)
);

create function public.works_before_write()
returns trigger
language plpgsql
as $$
begin
  if new.status <> 'rented' then
    new.returns_on = null;
  end if;
  new.updated_at = now();
  if new.published and (
    not exists (select 1 from public.work_copy where work_id = new.id and locale = 'nl') or
    not exists (select 1 from public.work_copy where work_id = new.id and locale = 'en') or
    not exists (select 1 from public.work_images where work_id = new.id)
  ) then
    raise exception 'Add Dutch and English text and a photo before publishing';
  end if;
  return new;
end;
$$;

create trigger works_before_write
before insert or update on public.works
for each row execute function public.works_before_write();

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone text check (phone is null or char_length(phone) <= 40),
  message text not null default '' check (char_length(message) <= 2000),
  locale text not null check (locale in ('nl', 'en')),
  work_id uuid references public.works (id) on delete set null,
  work_title text,
  artist_name text,
  work_status text check (work_status is null or work_status in ('available', 'rented', 'sold')),
  choice text check (choice is null or choice in ('buy', 'rent', 'similar', 'availability')),
  price_cents int check (price_cents is null or price_cents >= 0),
  months int check (months is null or months between 1 and 999),
  discount_percent int check (discount_percent is null or discount_percent between 0 and 100),
  base_monthly_cents int,
  monthly_cents int,
  total_cents int,
  savings_cents int,
  preferred_start date,
  round_to_cents int check (round_to_cents is null or round_to_cents in (1, 100)),
  round_mode text check (round_mode is null or round_mode in ('half_up', 'down', 'up')),
  round_apply text check (round_apply is null or round_apply in ('per_month', 'on_total')),
  delivery_method text,
  address_street text,
  address_extra text,
  address_postcode text,
  address_city text,
  address_country text,
  inbox_status text not null default 'new' check (inbox_status in ('new', 'contacted', 'closed')),
  owner_note text,
  constraint enquiries_delivery_shape check (
    (
      delivery_method is null
      and address_street is null and address_extra is null and address_postcode is null
      and address_city is null and address_country is null
    )
    or (
      delivery_method = 'pickup'
      and address_street is null and address_extra is null and address_postcode is null
      and address_city is null and address_country is null
    )
    or (
      delivery_method = 'shipping'
      and address_street is not null
      and char_length(address_street) between 1 and 120
      and char_length(btrim(address_street)) = char_length(address_street)
      and (address_extra is null or (
        char_length(address_extra) between 1 and 80
        and char_length(btrim(address_extra)) = char_length(address_extra)
      ))
      and address_postcode is not null
      and char_length(address_postcode) between 1 and 20
      and char_length(btrim(address_postcode)) = char_length(address_postcode)
      and address_city is not null
      and char_length(address_city) between 1 and 80
      and char_length(btrim(address_city)) = char_length(address_city)
      and address_country ~ '^[A-Z]{2}$'
    )
  )
);

create index enquiries_created_at on public.enquiries (created_at desc);
create index enquiries_inbox on public.enquiries (inbox_status);

create function public.enquiries_on_insert()
returns trigger
language plpgsql
as $$
begin
  if new.choice is null then
    if new.work_id is not null or char_length(btrim(new.message)) = 0 or new.months is not null
       or new.price_cents is not null or new.discount_percent is not null or new.preferred_start is not null
       or new.round_to_cents is not null then
      raise exception 'Invalid enquiry';
    end if;
  elsif new.choice = 'buy' then
    if new.work_id is null or new.work_status <> 'available' or new.price_cents is null
       or new.months is not null or new.discount_percent is not null or new.preferred_start is not null
       or new.round_to_cents is not null then
      raise exception 'Invalid enquiry';
    end if;
  elsif new.choice = 'rent' then
    if new.work_id is null or new.work_status <> 'available' or new.months is null
       or new.discount_percent is null or new.base_monthly_cents is null or new.monthly_cents is null
       or new.total_cents is null or new.savings_cents is null or new.price_cents is not null
       or new.round_to_cents is null or new.round_mode is null or new.round_apply is null then
      raise exception 'Invalid enquiry';
    end if;
  elsif new.choice = 'similar' then
    if new.work_id is null or new.work_status <> 'sold' or new.months is not null
       or new.price_cents is not null or new.discount_percent is not null or new.round_to_cents is not null then
      raise exception 'Invalid enquiry';
    end if;
  elsif new.choice = 'availability' then
    if new.work_id is null or new.work_status <> 'rented' or new.months is not null
       or new.price_cents is not null or new.discount_percent is not null or new.round_to_cents is not null then
      raise exception 'Invalid enquiry';
    end if;
  else
    raise exception 'Invalid enquiry';
  end if;
  if new.choice in ('buy', 'rent') then
    if new.delivery_method is null then
      raise exception 'Invalid enquiry';
    end if;
  elsif new.delivery_method is not null then
    raise exception 'Invalid enquiry';
  end if;
  return new;
end;
$$;

create trigger enquiries_on_insert
before insert on public.enquiries
for each row execute function public.enquiries_on_insert();

create function public.enquiries_on_update()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id or new.created_at is distinct from old.created_at
     or new.name is distinct from old.name or new.email is distinct from old.email
     or new.phone is distinct from old.phone or new.message is distinct from old.message
     or new.locale is distinct from old.locale
     or (new.work_id is distinct from old.work_id and new.work_id is not null)
     or new.work_title is distinct from old.work_title or new.artist_name is distinct from old.artist_name
     or new.work_status is distinct from old.work_status or new.choice is distinct from old.choice
     or new.price_cents is distinct from old.price_cents or new.months is distinct from old.months
     or new.discount_percent is distinct from old.discount_percent
     or new.base_monthly_cents is distinct from old.base_monthly_cents
     or new.monthly_cents is distinct from old.monthly_cents or new.total_cents is distinct from old.total_cents
     or new.savings_cents is distinct from old.savings_cents
     or new.preferred_start is distinct from old.preferred_start
     or new.round_to_cents is distinct from old.round_to_cents
     or new.round_mode is distinct from old.round_mode or new.round_apply is distinct from old.round_apply
     or new.delivery_method is distinct from old.delivery_method
     or new.address_street is distinct from old.address_street
     or new.address_extra is distinct from old.address_extra
     or new.address_postcode is distinct from old.address_postcode
     or new.address_city is distinct from old.address_city
     or new.address_country is distinct from old.address_country then
    raise exception 'Only the inbox status and the note can change';
  end if;
  return new;
end;
$$;

create trigger enquiries_on_update
before update on public.enquiries
for each row execute function public.enquiries_on_update();

create table public.documents (
  slug text not null check (slug in ('privacy', 'cookies', 'terms')),
  locale text not null check (locale in ('nl', 'en')),
  title text not null check (char_length(btrim(title)) > 0),
  body text not null check (char_length(btrim(body)) > 0),
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (slug, locale)
);

create trigger documents_touch
before update on public.documents
for each row execute function public.touch_updated_at();

create table public.rental_tiers (
  min_months int primary key check (min_months between 1 and 999),
  discount_percent int not null check (discount_percent between 0 and 100)
);

create function public.rental_tiers_keep_base()
returns trigger
language plpgsql
as $$
begin
  if not exists (select 1 from public.rental_tiers where min_months = 1) then
    raise exception 'One tier must start at 1 month';
  end if;
  return null;
end;
$$;

create constraint trigger rental_tiers_keep_base
after insert or update or delete on public.rental_tiers
deferrable initially deferred
for each row execute function public.rental_tiers_keep_base();

create table public.rental_pricing (
  id int primary key check (id = 1),
  round_to_cents int not null check (round_to_cents in (1, 100)),
  round_mode text not null check (round_mode in ('half_up', 'down', 'up')),
  round_apply text not null check (round_apply in ('per_month', 'on_total'))
);

create function public.rental_pricing_no_delete()
returns trigger
language plpgsql
as $$
begin
  raise exception 'The pricing rule cannot be removed';
end;
$$;

create trigger rental_pricing_no_delete
before delete on public.rental_pricing
for each row execute function public.rental_pricing_no_delete();

insert into public.rental_tiers (min_months, discount_percent) values
  (1, 0), (3, 5), (6, 10), (12, 15);
set constraints rental_tiers_keep_base immediate;
insert into public.rental_pricing (id, round_to_cents, round_mode, round_apply) values
  (1, 1, 'half_up', 'per_month');

create function public.replace_rental_tiers(rows jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_gallery_owner() then
    raise exception 'Not allowed';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(rows) as entered(min_months int, discount_percent int)
    where min_months is null or min_months < 1 or min_months > 999
       or discount_percent is null or discount_percent < 0 or discount_percent > 100
  ) or not exists (
    select 1 from jsonb_to_recordset(rows) as entered(min_months int) where min_months = 1
  ) or exists (
    select min_months from jsonb_to_recordset(rows) as entered(min_months int)
    group by min_months having count(*) > 1
  ) then
    raise exception 'Check the month breaks and the discounts';
  end if;
  delete from public.rental_tiers;
  insert into public.rental_tiers (min_months, discount_percent)
  select min_months, discount_percent
  from jsonb_to_recordset(rows) as entered(min_months int, discount_percent int);
end;
$$;

create function public.document_other_locale_published(p_slug text, p_locale text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents
    where slug = p_slug and locale <> p_locale and published
  );
$$;

create function public.save_document(
  p_slug text, p_title_nl text, p_body_nl text, p_title_en text, p_body_en text, p_published boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_gallery_owner() then
    raise exception 'Not allowed';
  end if;
  if p_slug not in ('privacy', 'cookies', 'terms')
     or char_length(btrim(p_title_nl)) = 0 or char_length(btrim(p_title_en)) = 0
     or char_length(btrim(p_body_nl)) = 0 or char_length(btrim(p_body_en)) = 0 then
    raise exception 'Both languages need a title and a text';
  end if;
  update public.documents
  set title = btrim(p_title_nl), body = p_body_nl, published = p_published
  where slug = p_slug and locale = 'nl';
  update public.documents
  set title = btrim(p_title_en), body = p_body_en, published = p_published
  where slug = p_slug and locale = 'en';
end;
$$;

insert into public.documents (slug, locale, title, body) values
('privacy', 'en', 'Privacy policy', $art33$
## Who we are

ART33 Gallery runs this website.

## What we store

When you send an enquiry we store your name, email address, and phone number if you give one. We also store your message, the language you were using, and the work, price, and rental period you asked about.

## Why

We store an enquiry so we can reply to you. We do not sell personal information and we do not use it for advertising. Sending an enquiry does not take a payment.

## How long

We keep an enquiry until the conversation is finished, and after that for as long as we need it for our own records. You can ask us to delete it through the contact form on this website.

## Cookies

The site stores one cookie on your device, named art33-language, so it can remember Dutch or English. The cookie page explains it.
$art33$),
('privacy', 'nl', 'Privacyverklaring', $art33$
## Wie we zijn

ART33 Gallery beheert deze website.

## Wat we bewaren

Als je een aanvraag stuurt, bewaren we je naam, e-mailadres en je telefoonnummer als je dat invult. We bewaren ook je bericht, de taal die je gebruikte, en het werk, de prijs en de huurperiode waar je naar vroeg.

## Waarom

We bewaren een aanvraag om je te kunnen antwoorden. We verkopen geen persoonsgegevens en gebruiken ze niet voor reclame. Een aanvraag is geen betaling.

## Hoe lang

We bewaren een aanvraag tot het contact is afgerond, en daarna zo lang als we die nodig hebben voor onze administratie. Via het contactformulier op deze website kun je vragen of we de aanvraag verwijderen.

## Cookies

De site zet één cookie op je apparaat, met de naam art33-language, om te onthouden of je Nederlands of Engels koos. De cookiepagina legt dat uit.
$art33$),
('cookies', 'en', 'Cookies', $art33$
## The language cookie

This website stores one cookie, art33-language. It remembers whether you chose Dutch or English, for one year. The site needs it to show the language you picked. It is not used to follow you across other websites.

## The admin

Signing in at the private admin address stores authentication cookies for that session. Visitors who only browse the collection do not get those cookies.

## Anything else

The site does not use advertising or analytics cookies.
$art33$),
('cookies', 'nl', 'Cookies', $art33$
## De taalcookie

Deze website zet één cookie, art33-language. Die onthoudt een jaar lang of je Nederlands of Engels koos. De site heeft de cookie nodig om de gekozen taal te tonen. We volgen je er niet mee op andere websites.

## De beheerpagina

Wie inlogt op het afgeschermde beheeradres, krijgt voor die sessie inlogcookies. Bezoekers die alleen de collectie bekijken, krijgen die cookies niet.

## Verder niets

De site gebruikt geen reclame- of analysecookies.
$art33$),
('terms', 'en', 'Terms', $art33$
## An enquiry is not a sale

Choosing Buy or Rent and sending the form tells the gallery what you would like. It does not buy or rent the painting, and it does not take a payment. The gallery confirms availability, delivery, and payment with you before anything is agreed.

## The price you see

The price on the work includes the custom frame. A rental uses the monthly price and the discount shown when you send the enquiry. That quoted price is what the gallery received. A later change on the website does not rewrite your enquiry.

## The painting

Each work in the collection is the original. The room view is there to compare sizes. The scale is approximate.
$art33$),
('terms', 'nl', 'Voorwaarden', $art33$
## Een aanvraag is geen koop

Als je Kopen of Huren kiest en het formulier verstuurt, laat je de galerie weten wat je wilt. Daarmee koop of huur je het werk nog niet, en er wordt niet betaald. De galerie bevestigt beschikbaarheid, bezorging en betaling met je voordat er iets is afgesproken.

## De prijs die je ziet

De prijs bij het werk is inclusief de lijst op maat. Bij huur gelden de maandprijs en de korting die je ziet op het moment dat je de aanvraag stuurt. Dat is de prijs die de galerie ontving. Een latere wijziging op de website verandert je aanvraag niet.

## Het werk

Elk werk in de collectie is het origineel. De weergave in de kamer is er om formaten te vergelijken. De schaal is bij benadering.
$art33$);

create view public.catalogue with (security_invoker = false) as
select
  w.id, w.slug, w.title, a.name as artist, w.year, w.width_cm, w.height_cm,
  w.buy_cents, w.rent_monthly_cents, w.status, w.wall_color, w.focus_x, w.focus_y, w.sort_at,
  en.origin as origin_en, en.medium as medium_en, en.alt as alt_en, en.description as description_en,
  nl.origin as origin_nl, nl.medium as medium_nl, nl.alt as alt_nl, nl.description as description_nl,
  i.canvas_path, i.preview_path, i.width_px, i.height_px
from public.works w
join public.artists a on a.id = w.artist_id
join public.work_copy en on en.work_id = w.id and en.locale = 'en'
join public.work_copy nl on nl.work_id = w.id and nl.locale = 'nl'
join public.work_images i on i.work_id = w.id
where w.published;

grant select on public.catalogue to anon, authenticated;

alter table public.gallery_owners enable row level security;
alter table public.artists enable row level security;
alter table public.works enable row level security;
alter table public.work_copy enable row level security;
alter table public.work_images enable row level security;
alter table public.enquiries enable row level security;
alter table public.documents enable row level security;
alter table public.rental_tiers enable row level security;
alter table public.rental_pricing enable row level security;

revoke all on public.gallery_owners, public.artists, public.works, public.work_copy, public.work_images,
  public.enquiries, public.documents, public.rental_tiers, public.rental_pricing
  from anon, authenticated;

grant select, insert, update, delete on public.artists, public.works, public.work_copy, public.work_images to authenticated;
grant select, delete on public.enquiries to authenticated;
grant update (inbox_status, owner_note) on public.enquiries to authenticated;
grant select on public.documents to anon;
grant select, update on public.documents to authenticated;
grant select on public.rental_tiers, public.rental_pricing to anon, authenticated;
grant update on public.rental_pricing to authenticated;

create policy artists_owner on public.artists for all to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());
create policy works_owner on public.works for all to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());
create policy work_copy_owner on public.work_copy for all to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());
create policy work_images_owner on public.work_images for all to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());
create policy enquiries_owner_read on public.enquiries for select to authenticated
  using (public.is_gallery_owner());
create policy enquiries_owner_update on public.enquiries for update to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());
create policy enquiries_owner_delete on public.enquiries for delete to authenticated
  using (public.is_gallery_owner());
create policy documents_public on public.documents for select to anon, authenticated
  using (published and public.document_other_locale_published(slug, locale));
create policy documents_owner on public.documents for select to authenticated
  using (public.is_gallery_owner());
create policy documents_owner_update on public.documents for update to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());
create policy rental_tiers_read on public.rental_tiers for select to anon, authenticated using (true);
create policy rental_pricing_read on public.rental_pricing for select to anon, authenticated using (true);
create policy rental_pricing_update on public.rental_pricing for update to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner() and id = 1);

revoke all on function public.is_gallery_owner() from public;
revoke all on function public.document_other_locale_published(text, text) from public;
revoke all on function public.replace_rental_tiers(jsonb) from public;
revoke all on function public.save_document(text, text, text, text, text, boolean) from public;
grant execute on function public.is_gallery_owner() to anon, authenticated;
grant execute on function public.document_other_locale_published(text, text) to anon, authenticated;
grant execute on function public.replace_rental_tiers(jsonb) to authenticated;
grant execute on function public.save_document(text, text, text, text, text, boolean) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artworks', 'artworks', true, 10485760, array['image/webp'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/webp'];

create policy artworks_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'artworks');
create policy artworks_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'artworks' and public.is_gallery_owner());
create policy artworks_update on storage.objects for update to authenticated
  using (bucket_id = 'artworks' and public.is_gallery_owner())
  with check (bucket_id = 'artworks' and public.is_gallery_owner());
create policy artworks_delete on storage.objects for delete to authenticated
  using (bucket_id = 'artworks' and public.is_gallery_owner());

notify pgrst, 'reload schema';
