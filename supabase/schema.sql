-- Ejecuta este script en el SQL Editor de tu proyecto de Supabase
-- (panel izquierdo: SQL Editor > New query).

-- Tabla con los datos de perfil que no maneja Supabase Auth por defecto.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  apellido text not null,
  zona text not null,
  iglesia text not null,
  asociacion text not null,
  rol text not null check (
    rol in ('Conquistador', 'Guía Mayor', 'Consejero', 'Director', 'Pastor')
  ),
  created_at timestamptz not null default now()
);

-- Campos agregados después de la primera versión de este script.
-- alter table ... add column if not exists es seguro de re-ejecutar
-- aunque ya hayas creado la tabla antes.
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists birthday date;
alter table public.profiles add column if not exists avatar_url text;
-- "En línea" se calcula con Supabase Realtime Presence (no toca la base de
-- datos); esta columna solo guarda la última vez que el usuario estuvo
-- activo, para poder mostrar "últ. vez ..." cuando no está conectado.
alter table public.profiles add column if not exists last_seen_at timestamptz not null default now();

-- Renombra club -> zona (antes el campo se llamaba "club").
alter table public.profiles add column if not exists zona text;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'club'
  ) then
    update public.profiles set zona = club where zona is null;
    alter table public.profiles drop column club;
  end if;
end $$;

update public.profiles set zona = '' where zona is null;
alter table public.profiles alter column zona set not null;

alter table public.profiles enable row level security;

-- drop policy if exists + create hace que este bloque sea seguro de
-- re-ejecutar (antes, volver a correr "create policy" fallaba con
-- "policy already exists" y eso abortaba TODO el script, incluyendo
-- las columnas nuevas que se intentaban agregar arriba).
drop policy if exists "Los usuarios pueden ver su propio perfil" on public.profiles;
create policy "Los usuarios pueden ver su propio perfil"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Los usuarios pueden actualizar su propio perfil" on public.profiles;
create policy "Los usuarios pueden actualizar su propio perfil"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "Los usuarios pueden crear su propio perfil" on public.profiles;
create policy "Los usuarios pueden crear su propio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Directorio de contactos: cualquier usuario autenticado puede ver los
-- perfiles de los demás (para poder buscarlos y escribirles). Los usuarios
-- solo pueden seguir actualizando/creando su propia fila (políticas arriba).
drop policy if exists "Los usuarios autenticados pueden ver otros perfiles" on public.profiles;
create policy "Los usuarios autenticados pueden ver otros perfiles"
  on public.profiles for select
  using (auth.role() = 'authenticated');

-- =========================================================================
-- Mensajería: chats, membresías y mensajes reales (con Realtime).
-- =========================================================================

create table if not exists public.chats (
  id text primary key,
  type text not null default 'group' check (type in ('direct', 'group', 'association')),
  association_code text,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_members (
  chat_id text not null references public.chats (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);

-- Recibos de entrega/lectura por miembro: permiten calcular los ✓ (enviado),
-- ✓✓ gris (entregado) y ✓✓ azul (leído) reales de los chats directos, en
-- vez de mostrar siempre "enviado". Cada miembro solo puede tocar su propia
-- fila (ver política de UPDATE más abajo).
alter table public.chat_members add column if not exists last_delivered_at timestamptz not null default now();
alter table public.chat_members add column if not exists last_read_at timestamptz not null default now();
-- Si el usuario "elimina" un chat, solo oculta para él los mensajes anteriores
-- a esta fecha. El historial del otro miembro no se toca.
alter table public.chat_members add column if not exists cleared_at timestamptz;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id text not null references public.chats (id) on delete cascade,
  -- null = mensaje del sistema (ej. bienvenida enviada por "ConquiChat").
  sender_id uuid references public.profiles (id) on delete set null,
  text text not null,
  created_at timestamptz not null default now()
);

-- Adjuntos de mensajes (fotos y archivos en Supabase Storage).
alter table public.messages add column if not exists attachment_url text;
alter table public.messages add column if not exists attachment_type text;
alter table public.messages add column if not exists attachment_name text;
alter table public.messages add column if not exists attachment_size bigint;
alter table public.messages add column if not exists attachment_mime text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'messages_attachment_type_check'
  ) then
    alter table public.messages
      add constraint messages_attachment_type_check
      check (
        attachment_type is null
        or attachment_type in ('image', 'file')
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'messages_content_check'
  ) then
    alter table public.messages
      add constraint messages_content_check
      check (
        length(trim(text)) > 0
        or attachment_url is not null
      );
  end if;
end $$;

create index if not exists messages_chat_id_created_at_idx
  on public.messages (chat_id, created_at);

-- Función auxiliar "security definer": evita la recursión infinita que
-- ocurriría si chat_members intentara filtrarse consultándose a sí misma
-- directamente dentro de su propia política de RLS.
create or replace function public.is_chat_member(_chat_id text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.chat_members
    where chat_id = _chat_id and user_id = auth.uid()
  );
$$;

alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Los miembros pueden ver sus chats" on public.chats;
create policy "Los miembros pueden ver sus chats"
  on public.chats for select
  using (public.is_chat_member(id));

drop policy if exists "Los miembros pueden ver la lista de miembros" on public.chat_members;
create policy "Los miembros pueden ver la lista de miembros"
  on public.chat_members for select
  using (public.is_chat_member(chat_id));

drop policy if exists "Los usuarios pueden unirse a un chat por sí mismos" on public.chat_members;
create policy "Los usuarios pueden unirse a un chat por sí mismos"
  on public.chat_members for insert
  with check (user_id = auth.uid());

drop policy if exists "Los usuarios pueden actualizar su propio estado de lectura" on public.chat_members;
create policy "Los usuarios pueden actualizar su propio estado de lectura"
  on public.chat_members for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Los miembros pueden ver los mensajes de sus chats" on public.messages;
create policy "Los miembros pueden ver los mensajes de sus chats"
  on public.messages for select
  using (
    public.is_chat_member(chat_id)
    and created_at > coalesce(
      (
        select cm.cleared_at
        from public.chat_members cm
        where cm.chat_id = messages.chat_id
          and cm.user_id = auth.uid()
      ),
      '-infinity'::timestamptz
    )
  );

-- =========================================================================
-- Bloqueo de usuarios y chats ocultos (eliminar chat).
-- =========================================================================

create table if not exists public.blocked_users (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.hidden_chats (
  user_id uuid not null references public.profiles (id) on delete cascade,
  chat_id text not null references public.chats (id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (user_id, chat_id)
);

-- En chats directos, impide que alguien bloqueado envíe mensajes al usuario
-- que lo bloqueó.
create or replace function public.is_direct_chat_sender_blocked(
  _chat_id text,
  _sender_id uuid
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.blocked_users bu
    join public.chat_members cm
      on cm.chat_id = _chat_id and cm.user_id = bu.blocker_id
    join public.chats c on c.id = _chat_id and c.type = 'direct'
    where bu.blocked_id = _sender_id
  );
$$;

alter table public.blocked_users enable row level security;
alter table public.hidden_chats enable row level security;

drop policy if exists "Los usuarios ven a quién bloquearon" on public.blocked_users;
create policy "Los usuarios ven a quién bloquearon"
  on public.blocked_users for select
  using (blocker_id = auth.uid());

drop policy if exists "Los usuarios pueden bloquear a otros" on public.blocked_users;
create policy "Los usuarios pueden bloquear a otros"
  on public.blocked_users for insert
  with check (blocker_id = auth.uid());

drop policy if exists "Los usuarios pueden desbloquear" on public.blocked_users;
create policy "Los usuarios pueden desbloquear"
  on public.blocked_users for delete
  using (blocker_id = auth.uid());

drop policy if exists "Los usuarios ven sus chats ocultos" on public.hidden_chats;
create policy "Los usuarios ven sus chats ocultos"
  on public.hidden_chats for select
  using (user_id = auth.uid());

drop policy if exists "Los usuarios pueden ocultar chats" on public.hidden_chats;
create policy "Los usuarios pueden ocultar chats"
  on public.hidden_chats for insert
  with check (user_id = auth.uid());

drop policy if exists "Los usuarios pueden mostrar chats ocultos" on public.hidden_chats;
create policy "Los usuarios pueden mostrar chats ocultos"
  on public.hidden_chats for delete
  using (user_id = auth.uid());

drop policy if exists "Los miembros pueden enviar mensajes a sus chats" on public.messages;
create policy "Los miembros pueden enviar mensajes a sus chats"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and public.is_chat_member(chat_id)
    and not public.is_direct_chat_sender_blocked(chat_id, auth.uid())
  );

-- Crea (o recupera, si ya existía) el chat directo 1 a 1 entre el usuario
-- actual y otro usuario. "security definer" le permite insertar la
-- membresía de LA OTRA persona también (algo que las políticas normales de
-- chat_members no permiten, ya que cada usuario solo puede insertarse a
-- sí mismo). El id es determinístico: "direct:<uuid menor>:<uuid mayor>".
create or replace function public.get_or_create_direct_chat(other_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_chat_id text;
begin
  if v_me is null then
    raise exception 'No autenticado';
  end if;
  if v_me = other_user_id then
    raise exception 'No puedes iniciar un chat contigo mismo';
  end if;
  if not exists (select 1 from public.profiles where id = other_user_id) then
    raise exception 'Usuario no encontrado';
  end if;

  select 'direct:' || string_agg(id::text, ':' order by id)
  into v_chat_id
  from (values (v_me), (other_user_id)) as pair(id);

  insert into public.chats (id, type) values (v_chat_id, 'direct')
  on conflict (id) do nothing;

  insert into public.chat_members (chat_id, user_id)
  values (v_chat_id, v_me), (v_chat_id, other_user_id)
  on conflict do nothing;

  return v_chat_id;
end;
$$;

grant execute on function public.get_or_create_direct_chat(uuid) to authenticated;

-- Grupos globales de cada asociación. El id sigue la convención
-- "assoc-" + código en minúsculas (ej. "ACD" -> "assoc-acd"), usada tanto
-- aquí como en el trigger de abajo y en el frontend (src/lib/mock-data.ts).
insert into public.chats (id, type, association_code) values
  ('assoc-acd', 'association', 'ACD'),
  ('assoc-adose', 'association', 'ADOSE'),
  ('assoc-ade', 'association', 'ADE'),
  ('assoc-adn', 'association', 'ADN'),
  ('assoc-mds', 'association', 'MDS'),
  ('assoc-adone', 'association', 'ADONE')
on conflict (id) do nothing;

-- Mensaje de bienvenida (del sistema, sender_id null) para cada grupo.
insert into public.messages (chat_id, sender_id, text)
select c.id, null, 'Bienvenido al grupo global de la asociación ' || c.association_code || ' 🎉'
from public.chats c
where c.type = 'association'
  and not exists (select 1 from public.messages m where m.chat_id = c.id);

-- Activa Realtime (INSERT/UPDATE/DELETE en vivo) para la tabla de mensajes.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- Activa Realtime para chat_members: así, cuando la otra persona lee/recibe
-- tus mensajes, tú ves el cambio de ✓ a ✓✓ en vivo, sin recargar.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_members'
  ) then
    alter publication supabase_realtime add table public.chat_members;
  end if;
end $$;

-- Activa Realtime para profiles: así, cuando alguien cambia su foto (o su
-- nombre/username/rol), a las personas con las que ya tiene un chat directo
-- se les actualiza al instante, sin recargar la página.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;

-- Crea automáticamente la fila de perfil cuando alguien se registra,
-- usando los datos extra enviados en supabase.auth.signUp({ options: { data } }),
-- y lo une automáticamente al grupo global de su asociación.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_chat_id text;
begin
  insert into public.profiles (
    id, nombre, apellido, zona, iglesia, asociacion, rol,
    username, bio, birthday
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'nombre',
    new.raw_user_meta_data ->> 'apellido',
    coalesce(
      new.raw_user_meta_data ->> 'zona',
      new.raw_user_meta_data ->> 'club'
    ),
    new.raw_user_meta_data ->> 'iglesia',
    new.raw_user_meta_data ->> 'asociacion',
    new.raw_user_meta_data ->> 'rol',
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'bio',
    nullif(new.raw_user_meta_data ->> 'birthday', '')::date
  );

  v_chat_id := 'assoc-' || lower(trim(new.raw_user_meta_data ->> 'asociacion'));

  insert into public.chat_members (chat_id, user_id)
  select v_chat_id, new.id
  where exists (select 1 from public.chats where id = v_chat_id)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Si alguien cambia su asociación en el perfil, lo movemos al grupo correcto
-- y lo sacamos de cualquier otro grupo de asociación donde estuviera mal.
create or replace function public.sync_profile_association()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_new_chat_id text;
begin
  if TG_OP = 'UPDATE' and OLD.asociacion is distinct from NEW.asociacion then
    v_new_chat_id := 'assoc-' || lower(trim(NEW.asociacion));

    delete from public.chat_members
    where user_id = NEW.id
      and chat_id like 'assoc-%'
      and chat_id is distinct from v_new_chat_id;

    insert into public.chat_members (chat_id, user_id)
    select v_new_chat_id, NEW.id
    where exists (select 1 from public.chats where id = v_new_chat_id)
    on conflict do nothing;
  end if;

  return NEW;
end;
$$;

drop trigger if exists on_profile_association_changed on public.profiles;

create trigger on_profile_association_changed
  after update of asociacion on public.profiles
  for each row execute procedure public.sync_profile_association();

-- Conteo real de miembros por grupo de asociación. Cuenta desde profiles
-- (fuente de verdad de "a qué asociación pertenece cada usuario"), no solo
-- chat_members, para que el número coincida aunque la membresía esté
-- desincronizada. Incluye asociaciones con 0 miembros.
create or replace function public.get_association_member_counts()
returns table(chat_id text, member_count bigint)
language sql
security definer
stable
set search_path = public
as $$
  select
    c.id as chat_id,
    count(p.id)::bigint as member_count
  from public.chats c
  left join public.profiles p
    on upper(trim(p.asociacion)) = upper(trim(c.association_code))
  where c.type = 'association'
  group by c.id;
$$;

grant execute on function public.get_association_member_counts() to authenticated;

-- Limpia membresías incorrectas (perfil dice una asociación, chat_members otra)
-- y asegura que cada usuario esté en el grupo que corresponde a su perfil.
delete from public.chat_members cm
using public.profiles p
where cm.user_id = p.id
  and cm.chat_id like 'assoc-%'
  and cm.chat_id <> 'assoc-' || lower(trim(p.asociacion));

insert into public.chat_members (chat_id, user_id)
select 'assoc-' || lower(trim(p.asociacion)), p.id
from public.profiles p
join public.chats c on c.id = 'assoc-' || lower(trim(p.asociacion))
on conflict do nothing;

-- Bucket de Storage para las fotos de perfil. Es público para lectura
-- (así los <img> se pueden mostrar sin firmar URLs), pero cada usuario solo
-- puede subir/actualizar archivos dentro de su propia carpeta ({user_id}/...).
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Las fotos de perfil son públicas" on storage.objects;
create policy "Las fotos de perfil son públicas"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Los usuarios pueden subir su propia foto" on storage.objects;
create policy "Los usuarios pueden subir su propia foto"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Los usuarios pueden actualizar su propia foto" on storage.objects;
create policy "Los usuarios pueden actualizar su propia foto"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Los usuarios pueden borrar su propia foto" on storage.objects;
create policy "Los usuarios pueden borrar su propia foto"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Bucket de Storage para fotos y archivos enviados en chats. Ruta:
-- {chat_id}/{user_id}/{archivo}. Los miembros del chat pueden leer;
-- cada usuario solo puede subir dentro de su carpeta en chats donde es miembro.
insert into storage.buckets (id, name, public)
values ('chat-attachments', 'chat-attachments', true)
on conflict (id) do nothing;

drop policy if exists "Los miembros pueden ver adjuntos de sus chats" on storage.objects;
create policy "Los miembros pueden ver adjuntos de sus chats"
  on storage.objects for select
  using (
    bucket_id = 'chat-attachments'
    and public.is_chat_member((storage.foldername(name))[1])
  );

drop policy if exists "Los miembros pueden subir adjuntos" on storage.objects;
create policy "Los miembros pueden subir adjuntos"
  on storage.objects for insert
  with check (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_chat_member((storage.foldername(name))[1])
  );

drop policy if exists "Los usuarios pueden borrar sus adjuntos" on storage.objects;
create policy "Los usuarios pueden borrar sus adjuntos"
  on storage.objects for delete
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
