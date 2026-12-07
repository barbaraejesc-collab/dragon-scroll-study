ALTER POLICY "cards readable by authenticated"
ON public.cards
USING (
  is_active = true
  OR id IN (
    SELECT unnest(s.queue)
    FROM public.flashcard_session_state s
    WHERE s.user_id = (SELECT auth.uid())
  )
);