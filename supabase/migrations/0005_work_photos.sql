-- Several photos per work. Safe to run again.
-- The first photo stays at {work_id}/canvas.webp. Later photos use {work_id}/{image_id}/canvas.webp.
-- Paste this whole file into the Supabase SQL editor. Do not re-run 0001.

alter table public.work_images add column if not exists id uuid;
alter table public.work_images add column if not exists sort int;

update public.work_images set id = gen_random_uuid() where id is null;
update public.work_images set sort = 0 where sort is null;

alter table public.work_images alter column id set default gen_random_uuid();
alter table public.work_images alter column sort set default 0;
alter table public.work_images alter column id set not null;
alter table public.work_images alter column sort set not null;

do $$
declare
  pk_name text;
  pk_def text;
begin
  select conname, pg_get_constraintdef(oid)
    into pk_name, pk_def
  from pg_constraint
  where conrelid = 'public.work_images'::regclass
    and contype = 'p';

  if pk_def = 'PRIMARY KEY (work_id)' then
    execute format('alter table public.work_images drop constraint %I', pk_name);
    alter table public.work_images add primary key (id);
  elsif pk_def is null then
    alter table public.work_images add primary key (id);
  end if;
end $$;

create unique index if not exists work_images_work_sort on public.work_images (work_id, sort);
create unique index if not exists work_images_canvas_path on public.work_images (canvas_path);

create or replace view public.catalogue as
select
  w.id, w.slug, w.title, a.name as artist, w.year, w.width_cm, w.height_cm,
  w.buy_cents, w.rent_monthly_cents, w.status, w.wall_color, w.focus_x, w.focus_y, w.sort_at,
  en.origin as origin_en, en.medium as medium_en, en.alt as alt_en, en.description as description_en,
  nl.origin as origin_nl, nl.medium as medium_nl, nl.alt as alt_nl, nl.description as description_nl,
  i.canvas_path, i.preview_path, i.width_px, i.height_px,
  (
    select coalesce(
      jsonb_agg(jsonb_build_object('canvas', canvas_path, 'preview', preview_path) order by sort, id),
      '[]'::jsonb
    )
    from public.work_images
    where work_id = w.id
  ) as photos
from public.works w
join public.artists a on a.id = w.artist_id
join public.work_copy en on en.work_id = w.id and en.locale = 'en'
join public.work_copy nl on nl.work_id = w.id and nl.locale = 'nl'
join lateral (
  select canvas_path, preview_path, width_px, height_px
  from public.work_images
  where work_id = w.id
  order by sort, id
  limit 1
) i on true
where w.published;

grant select on public.catalogue to anon, authenticated;

notify pgrst, 'reload schema';
