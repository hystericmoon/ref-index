-- The sites that look most like each listed site, matched from their card pictures on Colab
-- (scripts/similar-sites.ipynb) and loaded with scripts/similar-sites-sql.ts.
-- Shown as "Similar sites" on /site/<id>.

create table public.showcase_similar (
  item_id uuid not null references public.showcase_items(id) on delete cascade,
  similar_id uuid not null references public.showcase_items(id) on delete cascade,
  rank smallint not null,
  score real not null,
  primary key (item_id, rank),
  unique (item_id, similar_id),
  check (item_id <> similar_id)
);
-- The primary key covers item_id; this one is for deleting items.
create index showcase_similar_similar_idx on public.showcase_similar (similar_id);

alter table public.showcase_similar enable row level security;
revoke all on public.showcase_similar from anon, authenticated;
grant select on public.showcase_similar to anon, authenticated;
create policy "Anyone can read similar sites" on public.showcase_similar
  for select to anon, authenticated using (true);
