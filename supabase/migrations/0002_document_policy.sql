-- The public documents policy queried documents from inside its own check.
-- That recurses. This function reads the other locale as the table owner.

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

revoke all on function public.document_other_locale_published(text, text) from public;
grant execute on function public.document_other_locale_published(text, text) to anon, authenticated;

drop policy documents_public on public.documents;
create policy documents_public on public.documents for select to anon, authenticated
  using (published and public.document_other_locale_published(slug, locale));

notify pgrst, 'reload schema';
