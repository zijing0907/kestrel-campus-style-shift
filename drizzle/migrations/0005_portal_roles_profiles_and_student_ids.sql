-- 0005: portal-wide roles, shared profiles and Student ID format.

-- 1. Roles: 'staff' becomes 'library_staff'; 'finance_staff' is new.
ALTER TYPE public.app_role RENAME VALUE 'staff' TO 'library_staff';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'finance_staff';

-- Library staff tools are open to library_staff and admin only (never finance_staff).
CREATE OR REPLACE FUNCTION public.is_library_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('library_staff', 'admin')
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_library_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_library_staff(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.library_require_staff()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL
     OR (NOT public.has_role(auth.uid(), 'library_staff') AND NOT public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Library staff access is required';
  END IF;
END;
$$;

-- 2. RLS read policies that checked 'staff'.
DROP POLICY "Users read their own profile and staff read student profiles" ON public.profiles;
CREATE POLICY "Users read their own profile; library staff and admins read all"
ON public.profiles FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()) OR (SELECT public.is_library_staff((SELECT auth.uid()))));

DROP POLICY "Users read their own roles and staff read roles" ON public.user_roles;
CREATE POLICY "Users read their own roles; library staff and admins read all"
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_library_staff((SELECT auth.uid()))));

DROP POLICY "Students read their own holds and staff read all holds" ON public.library_holds;
CREATE POLICY "Students read their own holds; library staff and admins read all"
ON public.library_holds FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_library_staff((SELECT auth.uid()))));

DROP POLICY "Students read their own loans and staff read all loans" ON public.library_loans;
CREATE POLICY "Students read their own loans; library staff and admins read all"
ON public.library_loans FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_library_staff((SELECT auth.uid()))));

DROP POLICY "Students read their own fines and staff read all fines" ON public.library_fines;
CREATE POLICY "Students read their own fines; library staff and admins read all"
ON public.library_fines FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_library_staff((SELECT auth.uid()))));

DROP POLICY "Students read their own payments and staff read all payments" ON public.library_payments;
CREATE POLICY "Students read their own payments; library staff and admins read all"
ON public.library_payments FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_library_staff((SELECT auth.uid()))));

DROP POLICY "Users update only their own permitted profile fields" ON public.profiles;
CREATE POLICY "Users update only their own permitted profile fields"
ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

-- 3. Shared profile: programme and year of study; Student ID format.
ALTER TABLE public.profiles ADD COLUMN programme text;
ALTER TABLE public.profiles ADD COLUMN year_of_study smallint;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_year_of_study_check
  CHECK (year_of_study IS NULL OR year_of_study BETWEEN 1 AND 8);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_student_id_format_check
  CHECK (student_id IS NULL OR student_id ~ '^[0-9]{2}[A-Z]{3}[0-9]{5}$');

-- Users may only change full_name (column grant from 0000). Keep it tidy and stamp the change time.
CREATE OR REPLACE FUNCTION public.profiles_before_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.full_name := BTRIM(NEW.full_name);
  IF char_length(NEW.full_name) < 2 OR char_length(NEW.full_name) > 100 THEN
    RAISE EXCEPTION 'Full name must be between 2 and 100 characters';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.profiles_before_update() FROM public, anon, authenticated;
CREATE TRIGGER profiles_before_update
BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_before_update();

-- Student ID: 2-digit intake year + 3-letter faculty code + 5 digits, e.g. 26UEB00001.
CREATE OR REPLACE FUNCTION public.next_student_id(_faculty text DEFAULT 'UEB')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_prefix text;
  v_next integer;
BEGIN
  IF _faculty IS NULL OR _faculty !~ '^[A-Z]{3}$' THEN
    RAISE EXCEPTION 'Faculty code must be three capital letters';
  END IF;
  v_prefix := to_char(now() AT TIME ZONE 'Asia/Kuala_Lumpur', 'YY') || _faculty;
  PERFORM pg_advisory_xact_lock(hashtext('kestrel_student_id:' || v_prefix));
  SELECT COALESCE(MAX(RIGHT(student_id, 5)::integer), 0) + 1 INTO v_next
  FROM public.profiles WHERE student_id LIKE v_prefix || '%';
  IF v_next > 99999 THEN RAISE EXCEPTION 'No Student IDs left for %', v_prefix; END IF;
  RETURN v_prefix || LPAD(v_next::text, 5, '0');
END;
$$;

CREATE SEQUENCE public.staff_id_seq START 1;
CREATE OR REPLACE FUNCTION public.next_staff_id()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id text;
BEGIN
  LOOP
    v_id := 'STF' || LPAD(NEXTVAL('public.staff_id_seq')::text, 5, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE staff_id = v_id);
  END LOOP;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.next_student_id(text), public.next_staff_id() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_student_id(text), public.next_staff_id() TO service_role;

-- New sign-ups are students with an ID in the new format (replaces the KS numbering).
CREATE OR REPLACE FUNCTION public.handle_new_library_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, student_id)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), SPLIT_PART(COALESCE(NEW.email, 'Student'), '@', 1)),
    COALESCE(NEW.email, ''),
    public.next_student_id('UEB')
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$$;
DROP SEQUENCE public.library_student_id_seq;

-- 4. Only admins assign roles or change programme and year.
CREATE OR REPLACE FUNCTION public.admin_set_user_role(p_user_id uuid, p_role public.app_role, p_enabled boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Administrator access is required';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Account not found';
  END IF;
  IF p_enabled THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (p_user_id, p_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    IF p_role = 'student' THEN
      UPDATE public.profiles SET student_id = public.next_student_id('UEB')
      WHERE id = p_user_id AND student_id IS NULL;
    ELSE
      UPDATE public.profiles SET staff_id = public.next_staff_id()
      WHERE id = p_user_id AND staff_id IS NULL;
    END IF;
  ELSE
    IF p_role = 'admin' AND p_user_id = auth.uid() THEN
      RAISE EXCEPTION 'You cannot remove your own administrator role';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = p_user_id AND role = p_role;
    IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user_id) THEN
      RAISE EXCEPTION 'An account must keep at least one role';
    END IF;
  END IF;
  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_profile(p_user_id uuid, p_programme text, p_year_of_study integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Administrator access is required';
  END IF;
  IF p_year_of_study IS NOT NULL AND (p_year_of_study < 1 OR p_year_of_study > 8) THEN
    RAISE EXCEPTION 'Year of study must be between 1 and 8';
  END IF;
  UPDATE public.profiles
  SET programme = NULLIF(BTRIM(LEFT(COALESCE(p_programme, ''), 120)), ''), year_of_study = p_year_of_study
  WHERE id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
  RETURN jsonb_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_set_user_role(uuid, public.app_role, boolean), public.admin_update_profile(uuid, text, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, public.app_role, boolean), public.admin_update_profile(uuid, text, integer) TO authenticated, service_role;