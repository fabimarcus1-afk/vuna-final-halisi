CREATE TABLE public.farm_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 kind text NOT NULL CHECK (kind IN ('culture','elevage','stock','rappel')),
 name text NOT NULL,
 quantity numeric NOT NULL DEFAULT 0 CHECK (quantity >= 0),
 unit text NOT NULL DEFAULT '',
 notes text NOT NULL DEFAULT '',
 due_date date,
 completed boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.farm_records TO authenticated;
GRANT ALL ON public.farm_records TO service_role;
ALTER TABLE public.farm_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads records" ON public.farm_records FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Owner creates records" ON public.farm_records FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Owner updates records" ON public.farm_records FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Owner deletes records" ON public.farm_records FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE INDEX farm_records_owner_idx ON public.farm_records(user_id);