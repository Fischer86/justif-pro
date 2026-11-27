# CLAUDE.md — JustifPro

## Promesse produit
« Photographiez. On classe, on vérifie, votre comptable reçoit tout. »
Cible : artisans et petits commerçants (0 à 5 salariés), d'abord bâtiment et services de terrain.

## Architecture Web + Mobile Natif
- `/` : Site vitrine + walkthrough guidé animé ([SitePageShell.tsx](src/components/SitePageShell.tsx)).
- `/app` : Web App responsive & PWA installable ([WebAppShell.tsx](src/components/WebAppShell.tsx), [sw.js](public/sw.js), [manifest.json](public/manifest.json)).
- `out/` + `capacitor.config.ts` : Export statique Next.js prêt à être empaqueté en natif iOS/Android via Capacitor (`npx cap sync`).
- `mobile/` : Application Expo / React Native ([mobile/App.tsx](mobile/App.tsx)) réutilisant directement les moteurs métier TypeScript partagés dans `src/lib/`.

## Principes non négociables
1. **L'original n'est jamais modifié** : chaque pièce brute est conservée avec son empreinte SHA-256.
2. **Séparation stricte donnée extraite vs donnée validée** : `extraction` stocke la proposition IA (valeur, confiance, source) ; `validated` stocke la confirmation humaine.
3. **L'IA propose, l'utilisateur confirme** : les anomalies (doublons, HT+TVA≠TTC, confiance faible, photo illisible) sont signalées, jamais corrigées en silence.
4. **Questions en langage naturel en lecture seule** : l'IA traduit la question en requête structurée, l'app l'exécute sur les données validées et affiche le calcul exact. L'IA ne calcule jamais de mémoire.
5. **Reporting sur données validées uniquement** : toujours afficher la part de pièces non traitées.

## Modèle de données (Jour 1 — prêt pour V2 multi-utilisateurs)
- `organizations` (id, name, siret, dedicated_inbox_email, plan)
- `users` (id, org_id, role: `artisan_owner | employee | accountant`)
- `documents` (id, org_id, owner_id, type, status, original_path, sha256)
- `extractions` (id, document_id, model_used, escalated_to_sonnet, cost_eur, fields_json)
- `validations` (id, document_id, validated_by, validated_at, supplier, date, ht, tva, ttc, category, scope, chantier)
- `bank_transactions` (id, org_id, date, label, amount, matched_document_id, status)
- `jobs` (id, type, payload, status, attempts)
- `audit_logs` (id, org_id, actor_id, action, details, created_at)
