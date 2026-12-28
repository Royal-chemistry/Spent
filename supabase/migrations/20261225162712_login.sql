-- Kaizen login: an ID and a password, and a safe place for the planner and money data.
--
-- Everything is scrambled on the person's device before it gets here. This database never sees an ID,
-- a password, a recovery code or anything written in the app, so it has nothing readable to lose:
--   who     a hash of the ID
--   proof   a value worked out from the password (600,000 rounds). Only its hash is kept
--   locked  the key to the data, locked with the password. `rlocked` is the same key, locked with the recovery code
--   docs    the data, encrypted with that key, under scrambled names
--
-- The tables sit in a schema the API can't reach. The only way in is through the eight functions at the end.

create schema if not exists kaizen_private;
revoke all on schema kaizen_private from public;

create table kaizen_private.accounts (
  id uuid primary key default gen_random_uuid(),
  who bytea not null unique,
  proof bytea not null,
  locked text not null,
  code bytea not null,
  rlocked text not null,
  made timestamptz not null default now()
);
create table kaizen_private.sessions (
  token bytea primary key,
  account uuid not null references kaizen_private.accounts on delete cascade,
  used timestamptz not null default now(),
  ended boolean not null default false -- signed out from another device, on purpose: this one drops its copy of the data
);
create index sessions_account on kaizen_private.sessions (account);
create table kaizen_private.docs (
  account uuid not null references kaizen_private.accounts on delete cascade,
  name text not null,
  rev bigint not null,
  body text not null,
  primary key (account, name)
);
-- How often something was tried lately. `bucket` is a salted hash, so no ID or address can be read from it.
create table kaizen_private.tries (
  bucket bytea primary key,
  n int not null,
  since timestamptz not null
);
create table kaizen_private.salt (v uuid not null default gen_random_uuid());
insert into kaizen_private.salt default values;

alter table kaizen_private.accounts enable row level security;
alter table kaizen_private.sessions enable row level security;
alter table kaizen_private.docs enable row level security;
alter table kaizen_private.tries enable row level security;
alter table kaizen_private.salt enable row level security;

/* ---------- helpers ---------- */

-- 32 bytes written as hex, hashed once more before they're stored or compared. Anything else gives null.
create function kaizen_private.hashed(v text) returns bytea language sql immutable set search_path = '' as $$
  select case when v ~ '^[0-9a-f]{64}$' then sha256(decode(v, 'hex')) end
$$;

create function kaizen_private.is_key(v text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(v ~ '^[A-Za-z0-9_-]{80}$', false)
$$;

-- Where a request comes from. The first header is set by the network in front of the database and can't be faked;
-- in the second, only the last address can be trusted. A home or phone gets a whole IPv6 block, so that counts as one place.
create function kaizen_private.place() returns text language plpgsql stable set search_path = '' as $$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
  ip inet := coalesce(h ->> 'cf-connecting-ip', trim(regexp_replace(h ->> 'x-forwarded-for', '^.*,', '')))::inet;
begin
  return coalesce(case when family(ip) = 6 then host(network(set_masklen(ip, 64))) else host(ip) end, 'unknown');
exception when others then return 'unknown';
end $$;

create function kaizen_private.bucket(what text) returns bytea language sql stable set search_path = '' as $$
  select sha256(convert_to(v || '/' || what, 'UTF8')) from kaizen_private.salt
$$;

-- Counts one try. Gives the seconds to wait once there were too many, or 0. Counting comes before checking,
-- and holds the row, so a thousand tries at the same moment are still counted one by one.
create function kaizen_private.hit(what text, most int, span interval) returns int language plpgsql set search_path = '' as $$
declare r kaizen_private.tries;
begin
  insert into kaizen_private.tries as t values (kaizen_private.bucket(what), 1, now())
  on conflict (bucket) do update set
    n = case when t.since < now() - span then 1 else least(t.n, 1000000) + 1 end,
    since = case when t.since < now() - span then now() else t.since end
  returning t.* into r;
  return case when r.n > most then greatest(1, ceil(extract(epoch from r.since + span - now())))::int else 0 end;
end $$;

-- A try that turned out fine doesn't count.
create function kaizen_private.unhit(what text) returns void language sql set search_path = '' as $$
  update kaizen_private.tries set n = greatest(n - 1, 0) where bucket = kaizen_private.bucket(what)
$$;

-- Guessing a password or a recovery code: a few tries from one place for one ID, more for one place or one ID as a whole.
-- A guess is put on record first, in a request of its own (kaizen_try), and checked in the next one. The API lets a caller make a
-- request fail depending on its answer, and a failed request undoes all it did. By then the counting is already in.
create function kaizen_private.guess(who text) returns int language plpgsql set search_path = '' as $$
declare ip text := kaizen_private.place(); w int;
begin
  if random() < .02 then delete from kaizen_private.tries where since < now() - interval '1 day'; end if;
  w := kaizen_private.hit('ip ' || ip, 40, '15 minutes'); if w > 0 then return w; end if;
  w := kaizen_private.hit('pair ' || who || ' ' || ip, 6, '15 minutes'); if w > 0 then return w; end if;
  return kaizen_private.hit('id ' || who, 100, '1 hour');
end $$;

create function kaizen_private.record(who bytea, v text) returns bytea language sql stable set search_path = '' as $$
  select kaizen_private.bucket('try ' || encode(who, 'hex') || ' ' || v)
$$;

-- Whether this very guess was put on record a moment ago. `since < now()`: by an earlier request, not by this one.
create function kaizen_private.tried(who bytea, v text) returns boolean language sql stable set search_path = '' as $$
  select exists (select from kaizen_private.tries t where t.bucket = kaizen_private.record(who, v) and t.since < now() and t.since > now() - interval '5 minutes')
$$;

-- A right one doesn't count, once for each time it was put on record.
create function kaizen_private.guessed(who bytea, v text) returns void language plpgsql set search_path = '' as $$
declare ip text := kaizen_private.place(); w text := encode(who, 'hex');
begin
  delete from kaizen_private.tries where bucket = kaizen_private.record(who, v);
  if not found then return; end if;
  perform kaizen_private.unhit('ip ' || ip), kaizen_private.unhit('id ' || w);
  delete from kaizen_private.tries where bucket = kaizen_private.bucket('pair ' || w || ' ' || ip);
end $$;

-- A new sign-in: 244 random bits for the device, only their hash here. Twenty devices at most, the longest unused goes first.
-- Ended sign-ins are kept for a while too, and also twenty at most, so those devices can hear about it.
create function kaizen_private.enter(a uuid) returns text language plpgsql set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  delete from kaizen_private.sessions where used < now() - interval '60 days';
  delete from kaizen_private.sessions where token in (
    select x.token from (select s.token, row_number() over (partition by s.ended order by s.used desc) n from kaizen_private.sessions s where s.account = a) x where x.n > 19);
  insert into kaizen_private.sessions (token, account) values (kaizen_private.hashed(t), a);
  return t;
end $$;

-- Whose sign-in this is, or null when it has ended. Using it keeps it alive; 60 days unused ends it.
create function kaizen_private.account(t text) returns uuid language plpgsql set search_path = '' as $$
declare s kaizen_private.sessions;
begin
  select * into s from kaizen_private.sessions where token = kaizen_private.hashed(t) and not ended and used > now() - interval '60 days';
  if s.used < now() - interval '1 hour' then update kaizen_private.sessions set used = now() where token = s.token; end if;
  return s.account;
end $$;

create function kaizen_private.no(why text, wait int default null) returns json language sql immutable set search_path = '' as $$
  select json_strip_nulls(json_build_object('error', why, 'wait', wait))
$$;

-- For a device that's no longer signed in. `ended` only when that was done on purpose, so a device never throws its data away
-- because this database lost something.
create function kaizen_private.signed_out(t text) returns json language sql stable set search_path = '' as $$
  select json_strip_nulls(json_build_object('error', 'signed-out', 'ended', (select true from kaizen_private.sessions s where s.token = kaizen_private.hashed(t) and s.ended)))
$$;

create function kaizen_private.end_others(a uuid, t text) returns void language sql set search_path = '' as $$
  update kaizen_private.sessions set ended = true, used = now() where account = a and not ended and token is distinct from kaizen_private.hashed(t)
$$;

/* ---------- what the app can call ---------- */

-- "I'm about to say this for that ID." Counts it, and says nothing about whether it's right.
create function public.kaizen_try(who text, proof text) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare h bytea := kaizen_private.hashed(who); w int;
begin
  if h is null or kaizen_private.hashed(proof) is null then return kaizen_private.no('bad'); end if;
  w := kaizen_private.guess(encode(h, 'hex')); if w > 0 then return kaizen_private.no('wait', w); end if;
  insert into kaizen_private.tries values (kaizen_private.record(h, proof), 1, now()) on conflict (bucket) do update set since = now();
  return '{}';
end $$;

create function public.kaizen_signup(who text, proof text, locked text, code text, rlocked text) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare w int; a uuid;
begin
  if kaizen_private.hashed(who) is null or kaizen_private.hashed(proof) is null or kaizen_private.hashed(code) is null
     or not kaizen_private.is_key(locked) or not kaizen_private.is_key(rlocked) or not kaizen_private.tried(kaizen_private.hashed(who), proof) then return kaizen_private.no('bad'); end if;
  w := kaizen_private.hit('new ' || kaizen_private.place(), 10, '1 hour'); if w > 0 then return kaizen_private.no('wait', w); end if;
  if pg_total_relation_size('kaizen_private.docs') > 350000000 then return kaizen_private.no('full'); end if;
  insert into kaizen_private.accounts as x (who, proof, locked, code, rlocked)
    values (kaizen_private.hashed(who), kaizen_private.hashed(proof), locked, kaizen_private.hashed(code), rlocked)
    on conflict on constraint accounts_who_key do nothing returning x.id into a;
  if a is null then return kaizen_private.no('taken'); end if;
  w := kaizen_private.hit('new everywhere', 300, '1 day');
  if w > 0 then delete from kaizen_private.accounts x where x.id = a; return kaizen_private.no('wait', w); end if;
  perform kaizen_private.guessed(kaizen_private.hashed(who), proof);
  return json_build_object('token', kaizen_private.enter(a));
end $$;

-- A wrong password and an unknown ID get the same answer.
create function public.kaizen_signin(who text, proof text) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare x kaizen_private.accounts;
begin
  if not kaizen_private.tried(kaizen_private.hashed(who), proof) then return kaizen_private.no('bad'); end if;
  select * into x from kaizen_private.accounts a where a.who = kaizen_private.hashed(who) and a.proof = kaizen_private.hashed(proof);
  if x.id is null then return kaizen_private.no('wrong'); end if;
  perform kaizen_private.guessed(x.who, proof);
  return json_build_object('token', kaizen_private.enter(x.id), 'locked', x.locked);
end $$;

-- Saves what changed on this device and brings back what changed on others. A save only counts when it was made
-- on top of the newest version, so two devices can never overwrite each other without noticing.
create function public.kaizen_sync(token text, have jsonb default '{}', put jsonb default '{}') returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare a uuid := kaizen_private.account(token);
begin
  if a is null then return kaizen_private.signed_out(token); end if;
  if jsonb_typeof(have) <> 'object' or jsonb_typeof(put) <> 'object' or exists (
    select from jsonb_each(put) p where p.key !~ '^[A-Za-z0-9_-]{22}$' or coalesce(p.value ->> 'rev', '') !~ '^[0-9]{1,12}$'
      or coalesce(p.value ->> 'body', '?') !~ '^[A-Za-z0-9_-]*$' or length(p.value ->> 'body') > 800000
  ) or exists (select from jsonb_each_text(have) h where h.value !~ '^[0-9]{1,12}$') then return kaizen_private.no('bad'); end if;
  if put <> '{}' then
    perform from kaizen_private.accounts x where x.id = a for update; -- one save at a time
    begin
      update kaizen_private.docs d set rev = d.rev + 1, body = p.value ->> 'body'
        from jsonb_each(put) p where d.account = a and d.name = p.key and d.rev = (p.value ->> 'rev')::bigint;
      insert into kaizen_private.docs (account, name, rev, body)
        select a, p.key, 1, p.value ->> 'body' from jsonb_each(put) p where p.value ->> 'rev' = '0' on conflict do nothing;
      if (select sum(length(d.body)) > 12000000 or count(*) > 1500 from kaizen_private.docs d where d.account = a)
         or pg_total_relation_size('kaizen_private.docs') > 420000000 then raise exception 'full'; end if;
    exception when raise_exception then return kaizen_private.no('full');
    end;
  end if;
  return (
    select json_build_object(
      'saved', coalesce(json_object_agg(d.name, d.rev) filter (where mine), '{}'),
      'docs', coalesce(json_object_agg(d.name, json_build_object('rev', d.rev, 'body', d.body)) filter (where not mine and d.rev is distinct from (have ->> d.name)::bigint), '{}'))
    from (select x.*, coalesce(x.body = put -> x.name ->> 'body' and x.rev = (put -> x.name ->> 'rev')::bigint + 1, false) mine from kaizen_private.docs x where x.account = a) d
  );
end $$;

create function public.kaizen_signout(token text, everywhere boolean default false) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare a uuid := kaizen_private.account(token);
begin
  if everywhere then perform kaizen_private.end_others(a, token); end if;
  delete from kaizen_private.sessions s where s.account = a and s.token = kaizen_private.hashed(token);
  return '{}';
end $$;

-- A new password, or a new recovery code. Both need the current password, even while signed in.
create function public.kaizen_change(token text, proof text, new_proof text default null, new_locked text default null, new_code text default null, new_rlocked text default null) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare a uuid := kaizen_private.account(token); h bytea := (select x.who from kaizen_private.accounts x where x.id = a);
begin
  if a is null then return kaizen_private.signed_out(token); end if;
  if not kaizen_private.tried(h, proof)
     or (new_proof is not null and (kaizen_private.hashed(new_proof) is null or not kaizen_private.is_key(new_locked)))
     or (new_code is not null and (kaizen_private.hashed(new_code) is null or not kaizen_private.is_key(new_rlocked))) then return kaizen_private.no('bad'); end if;
  if not exists (select from kaizen_private.accounts x where x.id = a and x.proof = kaizen_private.hashed(proof)) then return kaizen_private.no('wrong'); end if;
  perform kaizen_private.guessed(h, proof);
  if new_proof is not null then
    update kaizen_private.accounts x set proof = kaizen_private.hashed(new_proof), locked = new_locked where x.id = a;
    perform kaizen_private.end_others(a, token); -- other devices sign in again
  end if;
  if new_code is not null then update kaizen_private.accounts x set code = kaizen_private.hashed(new_code), rlocked = new_rlocked where x.id = a; end if;
  return '{}';
end $$;

-- Forgot the password. With only the ID and the recovery code it gives back the locked key; the app then calls it again
-- with a new password and a new code, which replaces both, signs out every device and signs in this one.
create function public.kaizen_recover(who text, code text, new_proof text default null, new_locked text default null, new_code text default null, new_rlocked text default null) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare x kaizen_private.accounts;
begin
  if not kaizen_private.tried(kaizen_private.hashed(who), code) or (new_proof is not null and (
     kaizen_private.hashed(new_proof) is null or kaizen_private.hashed(new_code) is null or not kaizen_private.is_key(new_locked) or not kaizen_private.is_key(new_rlocked))) then return kaizen_private.no('bad'); end if;
  select * into x from kaizen_private.accounts a where a.who = kaizen_private.hashed(who) and a.code = kaizen_private.hashed(code);
  if x.id is null then return kaizen_private.no('wrong'); end if;
  if new_proof is null then return json_build_object('rlocked', x.rlocked); end if;
  perform kaizen_private.guessed(x.who, code);
  update kaizen_private.accounts a set proof = kaizen_private.hashed(new_proof), locked = new_locked, code = kaizen_private.hashed(new_code), rlocked = new_rlocked where a.id = x.id;
  perform kaizen_private.end_others(x.id, null);
  return json_build_object('token', kaizen_private.enter(x.id));
end $$;

create function public.kaizen_delete(token text, proof text) returns json
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare a uuid := kaizen_private.account(token); h bytea := (select x.who from kaizen_private.accounts x where x.id = a);
begin
  if a is null then return kaizen_private.signed_out(token); end if;
  if not kaizen_private.tried(h, proof) then return kaizen_private.no('bad'); end if;
  if not exists (select from kaizen_private.accounts x where x.id = a and x.proof = kaizen_private.hashed(proof)) then return kaizen_private.no('wrong'); end if;
  perform kaizen_private.guessed(h, proof);
  delete from kaizen_private.accounts x where x.id = a; -- its sign-ins and data go with it
  return '{}';
end $$;

/* ---------- who may do what ---------- */
revoke all on all tables in schema kaizen_private from public, anon, authenticated;
revoke all on all functions in schema kaizen_private from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'kaizen\_%' loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
