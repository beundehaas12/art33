-- One switch for the public site. Closed shows a work-in-progress page.
-- Safe to run again: a later run does not reopen or reclose the site.

create table if not exists public.site_gate (
  id int primary key check (id = 1),
  closed boolean not null default true
);

insert into public.site_gate (id, closed) values (1, true)
on conflict (id) do nothing;

create or replace function public.site_gate_no_delete()
returns trigger
language plpgsql
as $$
begin
  raise exception 'The site switch cannot be removed';
end;
$$;

drop trigger if exists site_gate_no_delete on public.site_gate;
create trigger site_gate_no_delete
before delete on public.site_gate
for each row execute function public.site_gate_no_delete();

alter table public.site_gate enable row level security;
drop policy if exists site_gate_read on public.site_gate;
drop policy if exists site_gate_update on public.site_gate;
create policy site_gate_read on public.site_gate for select to anon, authenticated using (true);
create policy site_gate_update on public.site_gate for update to authenticated
  using (public.is_gallery_owner()) with check (public.is_gallery_owner());

revoke all on public.site_gate from anon, authenticated;
grant select on public.site_gate to anon, authenticated;
grant update on public.site_gate to authenticated;
