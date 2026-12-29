-- ═══════════════════════════════════════════════════════════
-- VALENTINA LUCIA — Cierra el acceso directo a la base desde internet
--
-- La tienda, el admin y el bot entran a la base con su propia conexión (rol
-- postgres), que no depende de estos permisos. Lo que se cierra es la API
-- automática de Supabase: con la clave pública de la web cualquiera podía
-- leer pedidos, suscriptores, ventas y costos.
--
-- No borra ni cambia ningún dato. Reemplaza a rls.sql.
-- Para volver atrás: cerrar-acceso-publico.deshacer.sql
-- ═══════════════════════════════════════════════════════════
BEGIN;
SET LOCAL lock_timeout = '5s';

-- 1. RLS en todas las tablas: sin una política que lo permita, no se lee nada.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

-- 2. Se sacan las políticas que abrían datos a cualquiera.
DROP POLICY IF EXISTS "orders_select_by_id"     ON public.orders;
DROP POLICY IF EXISTS "orders_insert_public"    ON public.orders;
DROP POLICY IF EXISTS "orders_admin_all"        ON public.orders;
DROP POLICY IF EXISTS "productos_publicos_read" ON public.products;
DROP POLICY IF EXISTS "productos_admin_all"     ON public.products;
DROP POLICY IF EXISTS "sales_admin_all"         ON public.sales;

-- 3. Y los permisos de los roles públicos, también para las tablas futuras.
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES    FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;

COMMIT;

-- Comprobación: las dos cuentas tienen que dar 0.
SELECT
  (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity) AS tablas_sin_proteger,
  (SELECT count(*) FROM information_schema.role_table_grants
    WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')) AS permisos_publicos;
