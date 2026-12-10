create table public.zones (
  id int primary key,
  name text not null,
  emoji text not null,
  owner text,
  team text check (team in ('rojo','azul','amarillo','verde')),
  record int not null default 15,
  since timestamptz not null default now()
);

create table public.captures (
  id bigint generated always as identity primary key,
  zone_id int not null references public.zones(id),
  alias text not null,
  team text not null,
  reps int not null,
  prev_owner text,
  prev_team text,
  created_at timestamptz not null default now()
);

alter table public.zones enable row level security;
alter table public.captures enable row level security;
create policy "leer zonas" on public.zones for select to anon, authenticated using (true);
create policy "leer capturas" on public.captures for select to anon, authenticated using (true);
grant select on public.zones, public.captures to anon, authenticated;
revoke insert, update, delete, truncate on public.zones, public.captures from anon, authenticated;

-- Cada intento se abre en el servidor, que mide el tiempo. Nadie puede leer esta tabla.
create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  zone_id int not null references public.zones(id),
  alias text not null,
  team text not null,
  started_at timestamptz not null default now()
);
alter table public.attempts enable row level security;
revoke all on public.attempts from anon, authenticated;

create function public.start_attempt(p_zone int, p_alias text, p_team text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare a text := left(trim(regexp_replace(p_alias, '\s+', ' ', 'g')), 12); r uuid;
begin
  if a is null or length(a) < 2 then raise exception 'alias invalido'; end if;
  if p_team is null or p_team not in ('rojo','azul','amarillo','verde') then raise exception 'equipo invalido'; end if;
  delete from public.attempts where started_at < now() - interval '5 minutes';
  insert into public.attempts (zone_id, alias, team) values (p_zone, a, p_team) returning id into r;
  return r;
end $$;

-- La marca se enfria 1 rep cada 20 s, con un piso de 10
create function public.conquer(p_attempt uuid, p_reps int)
returns json language plpgsql security definer set search_path = '' as $$
declare z public.zones; t public.attempts; d int;
begin
  if p_reps is null or p_reps < 0 or p_reps > 110 then raise exception 'reps invalidas'; end if;
  delete from public.attempts where id = p_attempt returning * into t; -- un solo uso
  if not found then raise exception 'intento invalido'; end if;
  if now() - t.started_at < interval '8 seconds' then raise exception 'muy rapido'; end if;
  select * into z from public.zones where id = t.zone_id for update;
  d := greatest(least(10, z.record), z.record - floor(extract(epoch from now() - z.since) / 20)::int);
  if p_reps <= d then return json_build_object('won', false, 'defense', d); end if;
  update public.zones set owner = t.alias, team = t.team, record = p_reps, since = now() where id = z.id;
  insert into public.captures (zone_id, alias, team, reps, prev_owner, prev_team)
    values (z.id, t.alias, t.team, p_reps, z.owner, z.team);
  return json_build_object('won', true, 'defense', d);
end $$;
revoke execute on function public.start_attempt, public.conquer from public;
grant execute on function public.start_attempt, public.conquer to anon, authenticated;

insert into public.zones (id, name, emoji) values
 (0,'Trotadora','🏃'),(1,'Cuerda','🪢'),(2,'Bicicleta','🚴'),
 (3,'Dominadas','🙌'),(4,'Remo','🚣'),(5,'Bíceps','💪'),(6,'Saco','🥊'),
 (7,'Peso muerto','🏋️'),(8,'Press banca','🛋️'),(9,'Sentadilla','👑'),(10,'Prensa','🦵'),(11,'Kettlebell','🔔'),
 (12,'Burpees','🐸'),(13,'Plancha','🪵'),(14,'Abdominales','🍫'),(15,'Fondos','🪑'),
 (16,'Yoga','🧘'),(17,'Escalada','🧗'),(18,'Salto','🦘');

alter publication supabase_realtime add table public.zones, public.captures;
