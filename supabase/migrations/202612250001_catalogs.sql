-- Каталог Asta Queen. Подготовленная миграция, пока не применена.
create table public.catalogs (
  id text primary key,
  content jsonb not null
);
insert into public.catalogs (id, content)
values ('main', '{"categories":[],"products":[]}'::jsonb);
