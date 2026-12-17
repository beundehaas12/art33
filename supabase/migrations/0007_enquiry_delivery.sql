-- Delivery columns on enquiries. Safe to run again.
-- Paste this whole file into the Supabase SQL editor. Do not re-run 0001.

alter table public.enquiries add column if not exists delivery_method text;
alter table public.enquiries add column if not exists address_street text;
alter table public.enquiries add column if not exists address_extra text;
alter table public.enquiries add column if not exists address_postcode text;
alter table public.enquiries add column if not exists address_city text;
alter table public.enquiries add column if not exists address_country text;

-- "art33/checkout/v1 " is 18 characters. The JSON starts at position 19.
-- The update trigger freezes the enquiry, so it stays off only while the snapshot is copied.
do $$
declare
  enquiry record;
  head text;
  payload jsonb;
  note text;
  street text;
  extra text;
  postcode text;
  city text;
  country text;
begin
  alter table public.enquiries disable trigger enquiries_on_update;
  for enquiry in
    select id, message
    from public.enquiries
    where delivery_method is null
      and message like 'art33/checkout/v1 {%'
  loop
    head := split_part(enquiry.message, E'\n', 1);
    note := case
      when position(E'\n' in enquiry.message) = 0 then ''
      else substr(enquiry.message, position(E'\n' in enquiry.message) + 1)
    end;
    begin
      payload := substring(head from 19)::jsonb;
    exception when others then
      raise exception 'Could not read the checkout snapshot on enquiry %', enquiry.id;
    end;
    if payload->>'method' = 'pickup' then
      update public.enquiries
      set delivery_method = 'pickup', message = note
      where id = enquiry.id;
    elsif payload->>'method' = 'shipping' then
      street := nullif(btrim(payload #>> '{address,street}'), '');
      extra := nullif(btrim(payload #>> '{address,extra}'), '');
      postcode := nullif(btrim(payload #>> '{address,postcode}'), '');
      city := nullif(btrim(payload #>> '{address,city}'), '');
      country := payload #>> '{address,country}';
      if street is null or postcode is null or city is null or country is null
         or char_length(street) > 120 or char_length(postcode) > 20
         or char_length(city) > 80 or (extra is not null and char_length(extra) > 80)
         or country !~ '^[A-Z]{2}$' then
        raise exception 'Checkout address on enquiry % does not fit the delivery columns', enquiry.id;
      end if;
      update public.enquiries
      set delivery_method = 'shipping',
          address_street = street,
          address_extra = extra,
          address_postcode = postcode,
          address_city = city,
          address_country = country,
          message = note
      where id = enquiry.id;
    else
      raise exception 'Checkout snapshot on enquiry % has no delivery method', enquiry.id;
    end if;
  end loop;
  alter table public.enquiries enable trigger enquiries_on_update;
exception when others then
  alter table public.enquiries enable trigger enquiries_on_update;
  raise;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'enquiries_delivery_shape'
      and conrelid = 'public.enquiries'::regclass
  ) then
    alter table public.enquiries add constraint enquiries_delivery_shape check (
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
    );
  end if;
end $$;

create or replace function public.enquiries_on_insert()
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

create or replace function public.enquiries_on_update()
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
