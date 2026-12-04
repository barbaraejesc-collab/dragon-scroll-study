DROP POLICY IF EXISTS "progress insert own" ON public.card_progress;
DROP POLICY IF EXISTS "progress update own" ON public.card_progress;
REVOKE INSERT, UPDATE ON public.card_progress FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_card_answer(_card_id uuid, _is_correct boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.cards WHERE id = _card_id) THEN
    RAISE EXCEPTION 'Invalid card_id';
  END IF;

  INSERT INTO public.card_progress (
    user_id, card_id, correct_count, wrong_count, last_seen_at, updated_at
  )
  VALUES (
    v_user_id,
    _card_id,
    CASE WHEN _is_correct THEN 1 ELSE 0 END,
    CASE WHEN _is_correct THEN 0 ELSE 1 END,
    now(),
    now()
  )
  ON CONFLICT (user_id, card_id)
  DO UPDATE SET
    correct_count = public.card_progress.correct_count + CASE WHEN _is_correct THEN 1 ELSE 0 END,
    wrong_count = public.card_progress.wrong_count + CASE WHEN _is_correct THEN 0 ELSE 1 END,
    last_seen_at = now(),
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.record_card_answer(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_card_answer(uuid, boolean) TO authenticated;

DROP POLICY IF EXISTS "sessions insert own" ON public.study_sessions;
DROP POLICY IF EXISTS "sessions update own" ON public.study_sessions;
REVOKE INSERT, UPDATE ON public.study_sessions FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_study_session()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.study_sessions (user_id, study_date)
  VALUES (v_user_id, CURRENT_DATE)
  ON CONFLICT (user_id, study_date) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.record_study_session() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_study_session() TO authenticated;