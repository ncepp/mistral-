# DevisRelance

Site vitrine et workspace DevisRelance avec authentification Supabase optionnelle.

## Fonctionnalités

- Bouton « Commencer » et connexion par e-mail magic link
- Workspace personnel après connexion
- Gestion des clients et des devis
- Sélection de plusieurs devis pour préparer une relance
- Message personnalisable et envoi via l’application e-mail de l’utilisateur
- Historique des relances avec confirmation d’envoi
- Thèmes clair et sombre automatiques
- Mode local de secours si Supabase n’est pas configuré

## Configuration Supabase

Le projet Supabase doit contenir la migration `supabase/migrations/20261226180000_create_workspace.sql` avant d’utiliser les comptes.

Dans **Authentication → URL Configuration**, configure :

- Site URL : `https://ncepp.github.io/mistral-/`
- Redirect URLs : `https://ncepp.github.io/mistral-/` et `http://localhost:8000/**`

Dans GitHub **Settings → Secrets and variables → Actions**, ajoute :

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` ou `SUPABASE_ANON_KEY`

Le workflow GitHub Pages génère alors `supabase-config.js` au build, sans committer les valeurs.

## Technologies

HTML, CSS, JavaScript et Supabase JS via CDN, sans dépendance locale.

## Lancer le site

Ouvrir `index.html` dans un navigateur, ou servir le dossier en local :

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Puis ouvrir l’adresse locale affichée dans le terminal.

Sans configuration Supabase, le workspace utilise le `localStorage` du navigateur et les données ne sont pas synchronisées entre les appareils.
