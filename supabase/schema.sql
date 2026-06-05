-- ============================================================
-- ChefBoard — Schéma Supabase
-- À exécuter dans l'éditeur SQL de votre projet Supabase
-- ============================================================


-- ─── TABLES ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.users (
  id         UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email      TEXT NOT NULL,
  nom_restaurant TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.factures (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  fournisseur     TEXT NOT NULL DEFAULT '',
  date_livraison  DATE,
  total_ttc       NUMERIC(10, 2) DEFAULT 0,
  image_url       TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lignes_facture (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  facture_id    UUID REFERENCES public.factures(id) ON DELETE CASCADE NOT NULL,
  produit       TEXT NOT NULL DEFAULT '',
  quantite      NUMERIC(10, 3) DEFAULT 0,
  prix_unitaire NUMERIC(10, 2) DEFAULT 0,
  montant       NUMERIC(10, 2) DEFAULT 0
);


-- ─── INDEX ───────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_factures_user_id    ON public.factures(user_id);
CREATE INDEX IF NOT EXISTS idx_factures_created_at ON public.factures(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lignes_facture_id   ON public.lignes_facture(facture_id);


-- ─── TRIGGER : création auto du profil user ──────────────────
-- Crée une entrée dans public.users à chaque inscription

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, nom_restaurant)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nom_restaurant', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- ─── ROW LEVEL SECURITY ──────────────────────────────────────

ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.factures       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lignes_facture ENABLE ROW LEVEL SECURITY;

-- users : chacun ne voit que son profil
CREATE POLICY "users: lecture propre" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users: mise à jour propre" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "users: insertion propre" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- factures : CRUD sur ses propres factures
CREATE POLICY "factures: lecture propre" ON public.factures
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "factures: insertion propre" ON public.factures
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "factures: mise à jour propre" ON public.factures
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "factures: suppression propre" ON public.factures
  FOR DELETE USING (auth.uid() = user_id);

-- lignes_facture : accès via la facture parente
CREATE POLICY "lignes: lecture via facture" ON public.lignes_facture
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.factures
      WHERE id = lignes_facture.facture_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "lignes: insertion via facture" ON public.lignes_facture
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.factures
      WHERE id = lignes_facture.facture_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "lignes: suppression via facture" ON public.lignes_facture
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.factures
      WHERE id = lignes_facture.facture_id AND user_id = auth.uid()
    )
  );


-- ─── STORAGE ─────────────────────────────────────────────────
-- À exécuter APRÈS avoir créé le bucket "factures-images" dans
-- Storage > Buckets (cochez "Public bucket")

INSERT INTO storage.buckets (id, name, public)
VALUES ('factures-images', 'factures-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "storage: upload par l'utilisateur" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'factures-images' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "storage: lecture publique" ON storage.objects
  FOR SELECT USING (bucket_id = 'factures-images');
