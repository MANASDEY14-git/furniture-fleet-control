-- Fix remaining mutable search_path warnings on trigger functions
ALTER FUNCTION public.iob_set_value_and_timestamp() SET search_path = 'public';
ALTER FUNCTION public.update_telegram_chat_context_updated_at() SET search_path = 'public';
