-- Configure the owner email privately before allowing sign-ins.
create schema if not exists giggle_private;
revoke all on schema giggle_private from public, anon, authenticated;
create table giggle_private.owner_email (
  id boolean primary key default true check (id),
  email text not null
);
alter table giggle_private.owner_email enable row level security;
create function giggle_private.enroll_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and not exists (
    select from giggle_private.owner_email where email=lower(new.email)
  ) then
    raise exception 'Registration closed';
  end if;
  if new.email_confirmed_at is not null and exists (
    select from giggle_private.owner_email where email=lower(new.email)
  ) and not exists(select from public.store_owners) then
    insert into public.store_owners(user_id) values(new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function giggle_private.enroll_owner() from public, anon, authenticated;
create trigger enroll_store_owner after insert or update of email_confirmed_at on auth.users
for each row execute function giggle_private.enroll_owner();
