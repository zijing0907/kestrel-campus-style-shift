CREATE INDEX library_loans_book_idx ON public.library_loans (book_id);
CREATE INDEX library_payments_fine_idx ON public.library_payments (fine_id);