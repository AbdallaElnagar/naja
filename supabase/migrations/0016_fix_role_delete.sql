-- NAJA - 0016: role removal was silently cancelled.
--
-- 0011 defined protect_last_owner() to stop the last owner from being removed.
-- On DELETE it fell through to `return new`, and in a BEFORE DELETE trigger NEW
-- is NULL — returning NULL cancels the delete. The effect: no non-owner role
-- could ever be revoked (the statement succeeded and removed nothing), and
-- deleting a profile left an orphan user_roles row instead of cascading.
--
-- This replaces the function with the correct branches: DELETE returns OLD,
-- UPDATE returns NEW, and only the last owner is protected.

create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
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
