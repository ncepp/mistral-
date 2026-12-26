create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  company text,
  email text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  number text not null,
  amount numeric(12, 2) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  quote_ids uuid[] not null,
  subject text not null,
  body text not null,
  status text not null default 'prepared' check (status in ('prepared', 'sent')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create unique index if not exists clients_user_email_unique on public.clients (user_id, lower(email));
create index if not exists quotes_user_id_idx on public.quotes (user_id);
create index if not exists quotes_client_id_idx on public.quotes (client_id);
create index if not exists reminders_user_id_idx on public.reminders (user_id);
create index if not exists reminders_client_id_idx on public.reminders (client_id);

alter table public.clients enable row level security;
alter table public.quotes enable row level security;
alter table public.reminders enable row level security;

create policy "clients_select_owner" on public.clients for select to authenticated using ((select auth.uid()) = user_id);
create policy "clients_insert_owner" on public.clients for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "clients_update_owner" on public.clients for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "clients_delete_owner" on public.clients for delete to authenticated using ((select auth.uid()) = user_id);

create policy "quotes_select_owner" on public.quotes for select to authenticated using ((select auth.uid()) = user_id);
create policy "quotes_insert_owner" on public.quotes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "quotes_update_owner" on public.quotes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "quotes_delete_owner" on public.quotes for delete to authenticated using ((select auth.uid()) = user_id);

create policy "reminders_select_owner" on public.reminders for select to authenticated using ((select auth.uid()) = user_id);
create policy "reminders_insert_owner" on public.reminders for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "reminders_update_owner" on public.reminders for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "reminders_delete_owner" on public.reminders for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.clients, public.quotes, public.reminders to authenticated;
