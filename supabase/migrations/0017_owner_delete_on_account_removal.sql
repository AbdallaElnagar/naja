-- NAJA - 0017: an account that holds the last owner role could not be deleted.
--
-- 0016 fixed role removal, but the last-owner guard then blocked account
-- deletion itself: deleting auth.users cascades to profiles, which cascades to
-- user_roles, and the BEFORE DELETE guard raised "the last owner role cannot be
-- deleted" inside that cascade. The account delete failed with a 500 and the
-- user stayed behind.
--
-- The invariant worth keeping is "the last owner role cannot be stripped from an
-- existing account". A cascade that follows the removal of the profile is not
-- that: the account is already gone. So the guard now allows the row to go when
-- its profile no longer exists, and still blocks everything else.

create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if not exists (select 1 from public.profiles where id = old.user_id) then
      return old;
    end if;
    if old.role = 'owner'
       and (select count(*) from public.user_roles where role = 'owner') <= 1 then
      raise exception 'the last owner role cannot be deleted';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.role = 'owner' and new.role <> 'owner' then
    if (select count(*) from public.user_roles where role = 'owner') <= 1 then
      raise exception 'the last owner role cannot be demoted';
    end if;
  end if;

  return new;
end;
$$;
