-- Two more page types: sign-up and log-in pages.
alter table public.showcase_pages drop constraint showcase_pages_page_type_check;
alter table public.showcase_pages add constraint showcase_pages_page_type_check check (page_type in (
  'home', 'about', 'work-index', 'case-study', 'pricing', 'features', 'services',
  'shop', 'product-detail', 'blog-index', 'article', 'team', 'careers', 'contact',
  'menu', 'event', 'gallery', 'collection', 'signup', 'login', 'other'));
