-- Batch 2026-11-30-a: make public the hidden sites from the smaller galleries (lighter tier: screenshot,
-- categories, no design note). Checks: not hidden by an editor (reviewed_at is null), no AI flag, has a live
-- address, has a real screenshot (not a share image). Style UI rows become the "tools" kind through their
-- categories. Three.js and Apple Design Awards stay hidden.
-- Reverse with: update public.showcase_items set status = 'hidden' where unhide_batch = '2026-11-30-a';
update public.showcase_items i
set status = 'listed', unhide_batch = '2026-11-30-a'
where i.status = 'hidden'
  and i.reviewed_at is null
  and i.ai_flag is null
  and i.url is not null
  and i.thumb_path is not null
  and not i.thumb_is_share_image
  and exists (
    select 1 from public.showcase_features f
    where f.item_id = i.id
      and f.gallery = any (array[
        'Godly', 'LaudableApps', 'Framer Gallery', 'Land-book', 'Dark Mode Design', 'SiteInspire',
        'Design Nominees', 'CSS Winner', 'Siiimple', 'Admire The Web', 'Webdesign Inspiration',
        'Ecomm.design', 'Best Website Gallery', 'Curated', 'CSS Nectar', 'SaaS Landing Page', 'Banani',
        'GradientDeck UI', 'Style UI'
      ])
  );
