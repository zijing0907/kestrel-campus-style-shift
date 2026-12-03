CREATE OR REPLACE FUNCTION public.library_tick()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.library_issue_loan(p_student_number text, p_copy_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_student public.profiles%ROWTYPE;
  v_copy public.library_copies%ROWTYPE;
  v_hold public.library_holds%ROWTYPE;
  v_other_hold public.library_holds%ROWTYPE;
  v_released_copy public.library_copies%ROWTYPE;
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
  FOR v_other_hold IN
    SELECT * FROM public.library_holds
    WHERE student_id = v_student.id AND book_id = v_copy.book_id AND status IN ('waiting', 'ready')
    ORDER BY requested_at, id FOR UPDATE
  LOOP
    UPDATE public.library_holds SET status = 'collected', closed_at = public.library_now() WHERE id = v_other_hold.id;
    IF v_other_hold.status = 'ready' AND v_other_hold.copy_id IS NOT NULL AND v_other_hold.copy_id <> v_copy.id THEN
      SELECT * INTO v_released_copy FROM public.library_copies WHERE id = v_other_hold.copy_id FOR UPDATE;
      IF FOUND AND v_released_copy.status = 'on_hold_shelf' THEN
        UPDATE public.library_copies SET status = 'available' WHERE id = v_released_copy.id;
      END IF;
    END IF;
  END LOOP;
  UPDATE public.library_copies SET status = 'on_loan', current_borrower = v_student.id, due_date = v_loan.due_date WHERE id = v_copy.id;
  PERFORM public.library_tick();
  RETURN jsonb_build_object('success', true, 'loanId', v_loan.id, 'dueDate', v_loan.due_date);
END;
$function$;