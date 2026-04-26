-- kdb initial schema
-- RLS disabled; access via service_role only.

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- =========================================================================
-- contents
-- =========================================================================
create table if not exists contents (
  id uuid primary key default uuid_generate_v4(),
  type text not null check (type in ('movie', 'drama', 'variety', 'anime')),
  tmdb_id int unique,
  kmdb_id text,
  slug text unique,
  title_ko text,
  title_en text,
  original_title text,
  overview text,
  ai_review text,
  ai_review_generated_at timestamptz,
  release_date date,
  year int,
  runtime int,
  poster_url text,
  backdrop_url text,
  rating numeric(3, 1),
  vote_count int,
  popularity numeric,
  status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================================
-- people
-- =========================================================================
create table if not exists people (
  id uuid primary key default uuid_generate_v4(),
  tmdb_id int unique,
  slug text unique,
  name_ko text,
  name_en text,
  profile_url text,
  biography text,
  ai_bio text,
  birthday date,
  place_of_birth text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================================
-- credits (cast & crew)
-- =========================================================================
create table if not exists credits (
  id uuid primary key default uuid_generate_v4(),
  content_id uuid not null references contents(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  role text,
  character text,
  "order" int,
  unique (content_id, person_id, role, character)
);

-- =========================================================================
-- genres
-- =========================================================================
create table if not exists genres (
  id int primary key,
  name_ko text,
  name_en text
);

create table if not exists content_genres (
  content_id uuid not null references contents(id) on delete cascade,
  genre_id int not null references genres(id) on delete cascade,
  primary key (content_id, genre_id)
);

-- =========================================================================
-- watch_providers
-- =========================================================================
create table if not exists watch_providers (
  id uuid primary key default uuid_generate_v4(),
  content_id uuid not null references contents(id) on delete cascade,
  provider_name text,
  provider_logo text,
  link text,
  provider_type text check (provider_type in ('flatrate', 'rent', 'buy', 'free')),
  region text default 'KR',
  updated_at timestamptz not null default now()
);

-- =========================================================================
-- trailers
-- =========================================================================
create table if not exists trailers (
  id uuid primary key default uuid_generate_v4(),
  content_id uuid not null references contents(id) on delete cascade,
  youtube_id text,
  title text,
  official boolean,
  published_at timestamptz
);

-- =========================================================================
-- collections
-- =========================================================================
create table if not exists collections (
  id uuid primary key default uuid_generate_v4(),
  slug text unique,
  title text,
  description text,
  intro_text text,
  type text,
  cover_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists collection_items (
  collection_id uuid not null references collections(id) on delete cascade,
  content_id uuid not null references contents(id) on delete cascade,
  "order" int,
  primary key (collection_id, content_id)
);

-- =========================================================================
-- sync_logs
-- =========================================================================
create table if not exists sync_logs (
  id uuid primary key default uuid_generate_v4(),
  job_name text,
  status text,
  items_processed int,
  error text,
  started_at timestamptz,
  finished_at timestamptz
);

-- =========================================================================
-- indexes
-- =========================================================================
create index if not exists contents_type_popularity_idx
  on contents (type, popularity desc);
create index if not exists contents_type_release_date_idx
  on contents (type, release_date desc);

create index if not exists contents_slug_idx on contents (slug);
create index if not exists people_slug_idx on people (slug);
create index if not exists collections_slug_idx on collections (slug);

create index if not exists credits_content_id_idx on credits (content_id);
create index if not exists credits_person_id_idx on credits (person_id);

-- trigram fulltext indexes for title search (Korean/English)
create index if not exists contents_title_ko_trgm_idx
  on contents using gin (title_ko gin_trgm_ops);
create index if not exists contents_title_en_trgm_idx
  on contents using gin (title_en gin_trgm_ops);
create index if not exists contents_original_title_trgm_idx
  on contents using gin (original_title gin_trgm_ops);

-- =========================================================================
-- updated_at trigger
-- =========================================================================
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists contents_set_updated_at on contents;
create trigger contents_set_updated_at
  before update on contents
  for each row execute function set_updated_at();

drop trigger if exists people_set_updated_at on people;
create trigger people_set_updated_at
  before update on people
  for each row execute function set_updated_at();

drop trigger if exists collections_set_updated_at on collections;
create trigger collections_set_updated_at
  before update on collections
  for each row execute function set_updated_at();

drop trigger if exists watch_providers_set_updated_at on watch_providers;
create trigger watch_providers_set_updated_at
  before update on watch_providers
  for each row execute function set_updated_at();
