-- Vuelve a dejar la base ABIERTA, como estaba antes de cerrar-acceso-publico.sql
-- (29/12/2026: cualquier tabla se podía leer con la clave pública).
-- Usar solo si algo dejó de funcionar, y volver a cerrar lo antes posible.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
GRANT ALL ON ALL TABLES    IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES    TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;
COMMIT;
