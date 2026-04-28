create table if not exists knowledge_files (
  id text primary key,
  name text not null,
  content text,
  type text,
  tags text[],
  created_at timestamptz default now()
);

create table if not exists target_scripts (
  id text primary key,
  name text not null,
  content text,
  created_at timestamptz default now()
);

create table if not exists script_previews (
  script_id text primary key references target_scripts(id) on delete cascade,
  html text
);

alter table knowledge_files disable row level security;
alter table target_scripts disable row level security;
alter table script_previews disable row level security;
