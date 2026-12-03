CREATE OR REPLACE FUNCTION public.library_require_staff()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'staff') AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Library staff access is required';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.library_sync_fines()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.library_fines (loan_id, student_id, kind, amount)
  SELECT l.id, l.student_id, 'overdue',
    (GREATEST(COALESCE(l.closed_at::date, public.library_current_date()) - l.due_date, 0) * 0.50)::numeric(10,2)
  FROM public.library_loans l
  WHERE GREATEST(COALESCE(l.closed_at::date, public.library_current_date()) - l.due_date, 0) > 0
  ON CONFLICT (loan_id, kind) DO UPDATE SET amount = EXCLUDED.amount
  WHERE public.library_fines.kind = 'overdue' AND public.library_fines.amount <> EXCLUDED.amount;
END;
$$;

CREATE OR REPLACE FUNCTION public.library_tick()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_hold public.library_holds%ROWTYPE;
  v_copy public.library_copies%ROWTYPE;
BEGIN
  PERFORM public.library_sync_fines();

  FOR v_hold IN
    SELECT * FROM public.library_holds
    WHERE status = 'ready' AND expires_on < public.library_current_date()
    ORDER BY expires_on, ready_at FOR UPDATE
  LOOP
    UPDATE public.library_holds SET status = 'expired', closed_at = public.library_now() WHERE id = v_hold.id;
    UPDATE public.library_copies SET status = 'available'
    WHERE id = v_hold.copy_id AND status = 'on_hold_shelf';
  END LOOP;

  FOR v_copy IN
    SELECT c.* FROM public.library_copies c
    WHERE c.status = 'available'
      AND EXISTS (SELECT 1 FROM public.library_holds h WHERE h.book_id = c.book_id AND h.status = 'waiting')
    ORDER BY c.copy_code FOR UPDATE
  LOOP
    SELECT h.* INTO v_hold FROM public.library_holds h
    WHERE h.book_id = v_copy.book_id AND h.status = 'waiting'
      AND NOT public.library_is_blocked(h.student_id)
      AND (SELECT COUNT(*) FROM public.library_holds a WHERE a.student_id = h.student_id AND a.status IN ('waiting', 'ready')) < 3
      AND NOT EXISTS (SELECT 1 FROM public.library_loans l WHERE l.student_id = h.student_id AND l.book_id = h.book_id AND l.closed_at IS NULL)
    ORDER BY h.requested_at, h.id
    LIMIT 1 FOR UPDATE OF h;
    IF FOUND THEN
      UPDATE public.library_holds
      SET status = 'ready', copy_id = v_copy.id, ready_at = public.library_now(), expires_on = public.library_current_date() + 3
      WHERE id = v_hold.id;
      UPDATE public.library_copies SET status = 'on_hold_shelf' WHERE id = v_copy.id;
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.library_prepare()
RETURNS date LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.library_tick();
  RETURN public.library_current_date();
END;
$$;

CREATE OR REPLACE FUNCTION public.library_queue_positions()
RETURNS TABLE (hold_id uuid, queue_position integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH ranked AS (
    SELECT h.id, h.student_id,
      ROW_NUMBER() OVER (PARTITION BY h.book_id ORDER BY h.requested_at, h.id) AS position
    FROM public.library_holds h WHERE h.status = 'waiting'
  )
  SELECT id, position::integer FROM ranked WHERE student_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.library_reserve(p_book_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_book public.library_books%ROWTYPE;
  v_copy public.library_copies%ROWTYPE;
  v_hold public.library_holds%ROWTYPE;
  v_borrowable integer;
  v_position integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'student') THEN RAISE EXCEPTION 'A student account is required'; END IF;
  PERFORM public.library_tick();
  IF public.library_is_blocked(auth.uid()) THEN RAISE EXCEPTION 'Your account is blocked until outstanding fines are RM10 or less'; END IF;
  IF (SELECT COUNT(*) FROM public.library_holds WHERE student_id = auth.uid() AND status IN ('waiting', 'ready')) >= 3 THEN
    RAISE EXCEPTION 'You can have at most 3 active holds';
  END IF;
  IF EXISTS (SELECT 1 FROM public.library_holds WHERE student_id = auth.uid() AND book_id = p_book_id AND status IN ('waiting', 'ready')) THEN
    RAISE EXCEPTION 'You already have an active hold for this book';
  END IF;
  IF EXISTS (SELECT 1 FROM public.library_loans WHERE student_id = auth.uid() AND book_id = p_book_id AND closed_at IS NULL) THEN
    RAISE EXCEPTION 'You already have this book on loan';
  END IF;

  SELECT * INTO v_book FROM public.library_books WHERE id = p_book_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Book not found'; END IF;
  SELECT COUNT(*) INTO v_borrowable FROM public.library_copies
  WHERE book_id = p_book_id AND status IN ('available', 'on_loan', 'on_hold_shelf');
  IF v_borrowable = 0 THEN RAISE EXCEPTION 'This title has no copies that can be reserved'; END IF;

  SELECT * INTO v_copy FROM public.library_copies
  WHERE book_id = p_book_id AND status = 'available'
  ORDER BY copy_code LIMIT 1 FOR UPDATE;

  IF FOUND THEN
    INSERT INTO public.library_holds (book_id, student_id, copy_id, status, requested_at, ready_at, expires_on)
    VALUES (p_book_id, auth.uid(), v_copy.id, 'ready', public.library_now(), public.library_now(), public.library_current_date() + 3)
    RETURNING * INTO v_hold;
    UPDATE public.library_copies SET status = 'on_hold_shelf' WHERE id = v_copy.id;
    RETURN jsonb_build_object('holdId', v_hold.id, 'status', 'ready', 'copyCode', v_copy.copy_code, 'expiresOn', v_hold.expires_on);
  END IF;

  INSERT INTO public.library_holds (book_id, student_id, status, requested_at)
  VALUES (p_book_id, auth.uid(), 'waiting', public.library_now()) RETURNING * INTO v_hold;
  SELECT COUNT(*) + 1 INTO v_position FROM public.library_holds
  WHERE book_id = p_book_id AND status = 'waiting' AND (requested_at, id) < (v_hold.requested_at, v_hold.id);
  RETURN jsonb_build_object('holdId', v_hold.id, 'status', 'waiting', 'queuePosition', v_position);
END;
$$;

CREATE OR REPLACE FUNCTION public.library_cancel_hold(p_hold_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_hold public.library_holds%ROWTYPE;
BEGIN
  PERFORM public.library_tick();
  SELECT * INTO v_hold FROM public.library_holds
  WHERE id = p_hold_id AND student_id = auth.uid() AND status IN ('waiting', 'ready') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active hold not found'; END IF;
  UPDATE public.library_holds SET status = 'cancelled', closed_at = public.library_now() WHERE id = v_hold.id;
  IF v_hold.status = 'ready' THEN
    UPDATE public.library_copies SET status = 'available' WHERE id = v_hold.copy_id AND status = 'on_hold_shelf';
  END IF;
  PERFORM public.library_tick();
  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.library_renew_loan(p_loan_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_loan public.library_loans%ROWTYPE;
BEGIN
  PERFORM public.library_tick();
  SELECT * INTO v_loan FROM public.library_loans
  WHERE id = p_loan_id AND student_id = auth.uid() AND closed_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active loan not found'; END IF;
  IF public.library_is_blocked(auth.uid()) THEN RAISE EXCEPTION 'Your account is blocked until outstanding fines are RM10 or less'; END IF;
  IF v_loan.due_date < public.library_current_date() THEN RAISE EXCEPTION 'Overdue books cannot be renewed'; END IF;
  IF v_loan.renewals_used >= 2 THEN RAISE EXCEPTION 'This loan has used both renewals'; END IF;
  IF EXISTS (SELECT 1 FROM public.library_holds h WHERE h.book_id = v_loan.book_id AND h.student_id <> auth.uid() AND h.status = 'waiting')
     AND NOT EXISTS (SELECT 1 FROM public.library_copies c WHERE c.book_id = v_loan.book_id AND c.status = 'available') THEN
    RAISE EXCEPTION 'Another student is waiting and no other copy is free for them';
  END IF;
  UPDATE public.library_loans SET due_date = due_date + 14, renewals_used = renewals_used + 1 WHERE id = v_loan.id
  RETURNING due_date, renewals_used INTO v_loan.due_date, v_loan.renewals_used;
  UPDATE public.library_copies SET due_date = v_loan.due_date WHERE id = v_loan.copy_id;
  RETURN jsonb_build_object('success', true, 'dueDate', v_loan.due_date, 'renewalsRemaining', 2 - v_loan.renewals_used);
END;
$$;

CREATE OR REPLACE FUNCTION public.library_pay_fines()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_fine public.library_fines%ROWTYPE;
  v_total numeric(10,2) := 0;
BEGIN
  IF NOT public.has_role(auth.uid(), 'student') THEN RAISE EXCEPTION 'A student account is required'; END IF;
  PERFORM public.library_tick();
  FOR v_fine IN SELECT * FROM public.library_fines WHERE student_id = auth.uid() AND amount > paid_amount FOR UPDATE LOOP
    INSERT INTO public.library_payments (fine_id, student_id, amount, paid_at)
    VALUES (v_fine.id, auth.uid(), v_fine.amount - v_fine.paid_amount, public.library_now());
    UPDATE public.library_fines SET paid_amount = amount WHERE id = v_fine.id;
    v_total := v_total + (v_fine.amount - v_fine.paid_amount);
  END LOOP;
  IF v_total = 0 THEN RAISE EXCEPTION 'There are no outstanding fines to pay'; END IF;
  RETURN jsonb_build_object('success', true, 'paid', v_total, 'accountStatus', 'Active');
END;
$$;

CREATE OR REPLACE FUNCTION public.library_issue_loan(p_student_number text, p_copy_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_student public.profiles%ROWTYPE;
  v_copy public.library_copies%ROWTYPE;
  v_hold public.library_holds%ROWTYPE;
  v_loan public.library_loans%ROWTYPE;
BEGIN
  PERFORM public.library_require_staff();
  PERFORM public.library_tick();
  SELECT * INTO v_student FROM public.profiles WHERE student_id = UPPER(BTRIM(p_student_number));
  IF NOT FOUND THEN RAISE EXCEPTION 'Student ID not found'; END IF;
  IF public.library_is_blocked(v_student.id) THEN RAISE EXCEPTION 'This student account is blocked by outstanding fines'; END IF;
  IF (SELECT COUNT(*) FROM public.library_loans WHERE student_id = v_student.id AND closed_at IS NULL) >= 5 THEN
    RAISE EXCEPTION 'This student already has 5 active loans';
  END IF;
  SELECT * INTO v_copy FROM public.library_copies WHERE copy_code = UPPER(BTRIM(p_copy_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Copy ID not found'; END IF;
  IF EXISTS (SELECT 1 FROM public.library_loans WHERE student_id = v_student.id AND book_id = v_copy.book_id AND closed_at IS NULL) THEN
    RAISE EXCEPTION 'This student already has that title on loan';
  END IF;
  IF v_copy.status = 'on_hold_shelf' THEN
    SELECT * INTO v_hold FROM public.library_holds
    WHERE copy_id = v_copy.id AND student_id = v_student.id AND status = 'ready' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'This copy is reserved for another student'; END IF;
  ELSIF v_copy.status <> 'available' THEN
    RAISE EXCEPTION 'This copy is not available for borrowing';
  END IF;

  INSERT INTO public.library_loans (book_id, copy_id, student_id, issued_at, due_date)
  VALUES (v_copy.book_id, v_copy.id, v_student.id, public.library_now(), public.library_current_date() + 14)
  RETURNING * INTO v_loan;
  IF v_hold.id IS NOT NULL THEN
    UPDATE public.library_holds SET status = 'collected', closed_at = public.library_now() WHERE id = v_hold.id;
  END IF;
  UPDATE public.library_copies SET status = 'on_loan', current_borrower = v_student.id, due_date = v_loan.due_date WHERE id = v_copy.id;
  RETURN jsonb_build_object('success', true, 'loanId', v_loan.id, 'dueDate', v_loan.due_date);
END;
$$;

CREATE OR REPLACE FUNCTION public.library_return_copy(p_copy_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_copy public.library_copies%ROWTYPE;
  v_loan public.library_loans%ROWTYPE;
BEGIN
  PERFORM public.library_require_staff();
  PERFORM public.library_tick();
  SELECT * INTO v_copy FROM public.library_copies WHERE copy_code = UPPER(BTRIM(p_copy_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Copy ID not found'; END IF;
  SELECT * INTO v_loan FROM public.library_loans WHERE copy_id = v_copy.id AND closed_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This copy has no active loan'; END IF;
  UPDATE public.library_loans SET returned_at = public.library_now(), closed_at = public.library_now(), close_reason = 'returned' WHERE id = v_loan.id;
  UPDATE public.library_copies SET status = 'available', current_borrower = NULL, due_date = NULL WHERE id = v_copy.id;
  PERFORM public.library_sync_fines();
  PERFORM public.library_tick();
  RETURN jsonb_build_object('success', true, 'bookId', v_copy.book_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.library_mark_copy(p_copy_code text, p_status text, p_replacement_fee numeric DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_copy public.library_copies%ROWTYPE;
  v_loan public.library_loans%ROWTYPE;
BEGIN
  PERFORM public.library_require_staff();
  PERFORM public.library_tick();
  IF p_status NOT IN ('lost', 'damaged') THEN RAISE EXCEPTION 'Status must be lost or damaged'; END IF;
  SELECT * INTO v_copy FROM public.library_copies WHERE copy_code = UPPER(BTRIM(p_copy_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Copy ID not found'; END IF;
  SELECT * INTO v_loan FROM public.library_loans WHERE copy_id = v_copy.id AND closed_at IS NULL FOR UPDATE;
  IF FOUND AND p_status = 'damaged' THEN RAISE EXCEPTION 'Return the borrowed copy before marking it damaged'; END IF;
  IF FOUND AND p_status = 'lost' THEN
    IF p_replacement_fee IS NULL OR p_replacement_fee <= 0 OR p_replacement_fee > 100000 THEN
      RAISE EXCEPTION 'Enter a replacement fee greater than RM0';
    END IF;
    UPDATE public.library_loans SET closed_at = public.library_now(), close_reason = 'lost' WHERE id = v_loan.id;
    INSERT INTO public.library_fines (loan_id, student_id, kind, amount)
    VALUES (v_loan.id, v_loan.student_id, 'replacement', p_replacement_fee);
  END IF;
  UPDATE public.library_holds SET status = 'waiting', copy_id = NULL, ready_at = NULL, expires_on = NULL
  WHERE copy_id = v_copy.id AND status = 'ready';
  UPDATE public.library_copies SET status = p_status::public.library_copy_status, current_borrower = NULL, due_date = NULL WHERE id = v_copy.id;
  PERFORM public.library_sync_fines();
  PERFORM public.library_tick();
  RETURN jsonb_build_object('success', true, 'status', p_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.library_skip_days(p_days integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_offset integer;
BEGIN
  PERFORM public.library_require_staff();
  IF p_days < 1 OR p_days > 365 THEN RAISE EXCEPTION 'Choose between 1 and 365 days'; END IF;
  UPDATE public.library_clock SET day_offset = day_offset + p_days WHERE id = true RETURNING day_offset INTO v_offset;
  PERFORM public.library_tick();
  RETURN jsonb_build_object('success', true, 'currentDate', public.library_current_date(), 'dayOffset', v_offset);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.library_require_staff(), public.library_sync_fines(), public.library_tick(), public.library_prepare(), public.library_queue_positions(), public.library_reserve(uuid), public.library_cancel_hold(uuid), public.library_renew_loan(uuid), public.library_pay_fines(), public.library_issue_loan(text, text), public.library_return_copy(text), public.library_mark_copy(text, text, numeric), public.library_skip_days(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.library_prepare(), public.library_queue_positions(), public.library_reserve(uuid), public.library_cancel_hold(uuid), public.library_renew_loan(uuid), public.library_pay_fines(), public.library_issue_loan(text, text), public.library_return_copy(text), public.library_mark_copy(text, text, numeric), public.library_skip_days(integer) TO authenticated, service_role;
