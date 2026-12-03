CREATE TYPE public.app_role AS ENUM ('student', 'staff', 'admin');
CREATE TYPE public.library_copy_status AS ENUM ('available', 'on_loan', 'on_hold_shelf', 'reference_only', 'lost', 'damaged');
CREATE TYPE public.library_hold_status AS ENUM ('waiting', 'ready', 'collected', 'cancelled', 'expired');
CREATE TYPE public.library_fine_kind AS ENUM ('overdue', 'replacement');

CREATE SEQUENCE public.library_student_id_seq START 1;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  student_id text UNIQUE,
  staff_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "Users read their own profile and staff read student profiles"
ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users update only their own permitted profile fields"
ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Users read their own roles and staff read roles"
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_library_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, student_id)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), SPLIT_PART(COALESCE(NEW.email, 'Student'), '@', 1)),
    COALESCE(NEW.email, ''),
    'KS' || LPAD(NEXTVAL('public.library_student_id_seq')::text, 6, '0')
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_library
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_library_user();

CREATE TABLE public.library_clock (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  day_offset integer NOT NULL DEFAULT 0 CHECK (day_offset >= 0)
);
GRANT SELECT ON public.library_clock TO authenticated;
GRANT ALL ON public.library_clock TO service_role;
ALTER TABLE public.library_clock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read the library date" ON public.library_clock FOR SELECT TO authenticated USING (true);
INSERT INTO public.library_clock (id, day_offset) VALUES (true, 0);

CREATE TABLE public.library_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn text NOT NULL UNIQUE,
  title text NOT NULL,
  author text NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.library_books TO authenticated;
GRANT ALL ON public.library_books TO service_role;
ALTER TABLE public.library_books ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read the catalogue" ON public.library_books FOR SELECT TO authenticated USING (true);

CREATE TABLE public.library_copies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  copy_code text NOT NULL UNIQUE,
  status public.library_copy_status NOT NULL DEFAULT 'available',
  current_borrower uuid REFERENCES public.profiles(id),
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.library_copies TO authenticated;
GRANT ALL ON public.library_copies TO service_role;
ALTER TABLE public.library_copies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read copy availability" ON public.library_copies FOR SELECT TO authenticated USING (true);
CREATE INDEX library_copies_book_status_idx ON public.library_copies (book_id, status);
CREATE INDEX library_copies_borrower_idx ON public.library_copies (current_borrower);

CREATE TABLE public.library_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  copy_id uuid REFERENCES public.library_copies(id),
  status public.library_hold_status NOT NULL DEFAULT 'waiting',
  requested_at timestamptz NOT NULL DEFAULT now(),
  ready_at timestamptz,
  expires_on date,
  closed_at timestamptz
);
GRANT SELECT ON public.library_holds TO authenticated;
GRANT ALL ON public.library_holds TO service_role;
ALTER TABLE public.library_holds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own holds and staff read all holds"
ON public.library_holds FOR SELECT TO authenticated
USING (student_id = auth.uid() OR public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));
CREATE UNIQUE INDEX library_one_active_hold_per_student_book ON public.library_holds (student_id, book_id) WHERE status IN ('waiting', 'ready');
CREATE UNIQUE INDEX library_one_ready_hold_per_copy ON public.library_holds (copy_id) WHERE status = 'ready';
CREATE INDEX library_holds_queue_idx ON public.library_holds (book_id, status, requested_at, id);
CREATE INDEX library_holds_student_idx ON public.library_holds (student_id, status);

CREATE TABLE public.library_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.library_books(id),
  copy_id uuid NOT NULL REFERENCES public.library_copies(id),
  student_id uuid NOT NULL REFERENCES public.profiles(id),
  issued_at timestamptz NOT NULL DEFAULT now(),
  due_date date NOT NULL,
  renewals_used integer NOT NULL DEFAULT 0 CHECK (renewals_used BETWEEN 0 AND 2),
  returned_at timestamptz,
  closed_at timestamptz,
  close_reason text CHECK (close_reason IN ('returned', 'lost'))
);
GRANT SELECT ON public.library_loans TO authenticated;
GRANT ALL ON public.library_loans TO service_role;
ALTER TABLE public.library_loans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own loans and staff read all loans"
ON public.library_loans FOR SELECT TO authenticated
USING (student_id = auth.uid() OR public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));
CREATE UNIQUE INDEX library_one_active_loan_per_copy ON public.library_loans (copy_id) WHERE closed_at IS NULL;
CREATE UNIQUE INDEX library_one_active_loan_per_student_book ON public.library_loans (student_id, book_id) WHERE closed_at IS NULL;
CREATE INDEX library_loans_student_history_idx ON public.library_loans (student_id, issued_at DESC);
CREATE INDEX library_loans_due_idx ON public.library_loans (due_date) WHERE closed_at IS NULL;

CREATE TABLE public.library_fines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES public.library_loans(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind public.library_fine_kind NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  paid_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0 AND paid_amount <= amount),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (loan_id, kind)
);
GRANT SELECT ON public.library_fines TO authenticated;
GRANT ALL ON public.library_fines TO service_role;
ALTER TABLE public.library_fines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own fines and staff read all fines"
ON public.library_fines FOR SELECT TO authenticated
USING (student_id = auth.uid() OR public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));
CREATE INDEX library_fines_student_idx ON public.library_fines (student_id);

CREATE TABLE public.library_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fine_id uuid NOT NULL REFERENCES public.library_fines(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  paid_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.library_payments TO authenticated;
GRANT ALL ON public.library_payments TO service_role;
ALTER TABLE public.library_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own payments and staff read all payments"
ON public.library_payments FOR SELECT TO authenticated
USING (student_id = auth.uid() OR public.has_role(auth.uid(), 'staff') OR public.has_role(auth.uid(), 'admin'));
CREATE INDEX library_payments_student_idx ON public.library_payments (student_id, paid_at DESC);

CREATE OR REPLACE FUNCTION public.library_current_date()
RETURNS date LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CURRENT_DATE + COALESCE((SELECT day_offset FROM public.library_clock WHERE id = true), 0);
$$;
CREATE OR REPLACE FUNCTION public.library_now()
RETURNS timestamptz LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT now() + make_interval(days => COALESCE((SELECT day_offset FROM public.library_clock WHERE id = true), 0));
$$;
CREATE OR REPLACE FUNCTION public.library_outstanding(_student_id uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(GREATEST(amount - paid_amount, 0)), 0)::numeric(10,2) FROM public.library_fines WHERE student_id = _student_id;
$$;
CREATE OR REPLACE FUNCTION public.library_is_blocked(_student_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.library_outstanding(_student_id) > 10;
$$;
REVOKE EXECUTE ON FUNCTION public.library_current_date(), public.library_now(), public.library_outstanding(uuid), public.library_is_blocked(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.library_current_date(), public.library_now(), public.library_outstanding(uuid), public.library_is_blocked(uuid) TO authenticated, service_role;

INSERT INTO public.library_books (id, isbn, title, author, category, description) VALUES
('10000000-0000-0000-0000-000000000001', '9780133357513', 'Database Systems', 'Thomas Connolly and Carolyn Begg', 'Computer Science', 'A practical foundation in relational modelling, SQL and database design.'),
('10000000-0000-0000-0000-000000000002', '9780132350884', 'Clean Code', 'Robert C. Martin', 'Software Engineering', 'Principles and case studies for writing readable, maintainable software.'),
('10000000-0000-0000-0000-000000000003', '9780262046305', 'Introduction to Algorithms', 'Thomas H. Cormen et al.', 'Computer Science', 'A comprehensive guide to algorithms, data structures and analysis.'),
('10000000-0000-0000-0000-000000000004', '9780465050659', 'The Design of Everyday Things', 'Don Norman', 'Design', 'How thoughtful design makes everyday products easier to understand and use.'),
('10000000-0000-0000-0000-000000000005', '9780133594140', 'Computer Networks', 'Andrew S. Tanenbaum', 'Networking', 'Network layers, protocols, security and modern connected systems.'),
('10000000-0000-0000-0000-000000000006', '9780262537073', 'Artificial Intelligence: A Guide', 'Michael Wooldridge', 'Artificial Intelligence', 'An accessible introduction to intelligent systems and their social impact.'),
('10000000-0000-0000-0000-000000000007', '9781492082798', 'Software Engineering at Google', 'Titus Winters et al.', 'Software Engineering', 'Lessons about engineering culture, tools and sustainable codebases.'),
('10000000-0000-0000-0000-000000000008', '9781529719000', 'Campus Research Handbook', 'Kestrel Bay Learning Centre', 'Reference', 'A fictional reference guide to research, citation and academic writing.');

INSERT INTO public.library_copies (book_id, copy_code, status) VALUES
('10000000-0000-0000-0000-000000000001', 'KB-DB-001', 'available'),
('10000000-0000-0000-0000-000000000001', 'KB-DB-002', 'available'),
('10000000-0000-0000-0000-000000000001', 'KB-DB-003', 'damaged'),
('10000000-0000-0000-0000-000000000002', 'KB-CC-001', 'available'),
('10000000-0000-0000-0000-000000000002', 'KB-CC-002', 'available'),
('10000000-0000-0000-0000-000000000002', 'KB-CC-003', 'available'),
('10000000-0000-0000-0000-000000000003', 'KB-AL-001', 'available'),
('10000000-0000-0000-0000-000000000003', 'KB-AL-002', 'available'),
('10000000-0000-0000-0000-000000000004', 'KB-DE-001', 'available'),
('10000000-0000-0000-0000-000000000004', 'KB-DE-002', 'available'),
('10000000-0000-0000-0000-000000000005', 'KB-CN-001', 'available'),
('10000000-0000-0000-0000-000000000005', 'KB-CN-002', 'lost'),
('10000000-0000-0000-0000-000000000006', 'KB-AI-001', 'available'),
('10000000-0000-0000-0000-000000000006', 'KB-AI-002', 'available'),
('10000000-0000-0000-0000-000000000007', 'KB-SE-001', 'available'),
('10000000-0000-0000-0000-000000000007', 'KB-SE-002', 'available'),
('10000000-0000-0000-0000-000000000008', 'KB-REF-001', 'reference_only'),
('10000000-0000-0000-0000-000000000008', 'KB-REF-002', 'reference_only');
