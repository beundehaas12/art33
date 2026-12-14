-- Visitors need to read published legal pages. Row policies still hide drafts.

grant select on public.documents to anon;

notify pgrst, 'reload schema';
