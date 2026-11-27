# JustifPro — Démo Artisan & Cabinet Comptable

« Photographiez. On classe, on vérifie, votre comptable reçoit tout. »

## Structure du projet
- `/` : Site vitrine et visite guidée animée (`src/components/SitePageShell.tsx`)
- `/app/` : Web App & PWA installable hors ligne (`src/components/WebAppShell.tsx`, `public/sw.js`, `public/manifest.json`)
- `src/lib/` : Moteurs métier TypeScript (extraction Factur-X XML, détection d'anomalies/doublons, rapprochement bancaire, requêtes en lecture seule, exports XLSX/CSV/ZIP)
- `supabase/schema.sql` : Schéma Postgres + RLS Jour 1
- `capacitor.config.ts` & `mobile/` : Cibles mobiles natives (Capacitor sur `out/` et Expo React Native partageant `src/lib/`)

## Développement & Tests
```bash
npm install
npx tsx src/lib/__tests__/core.test.ts
npm run lint
npm run build
```

## Déploiement Vercel
```bash
npx vercel --prod
```
Le fichier `vercel.json` est préconfiguré pour l'export statique Next.js (`out/`), les URLs propres et les en-têtes PWA (`sw.js` / `manifest.json`).
