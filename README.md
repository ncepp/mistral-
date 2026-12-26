# DevisRelance

Site vitrine et workspace local pour DevisRelance.

## Fonctionnalités

- Gestion des clients : nom, entreprise et e-mail
- Création et suivi des devis
- Sélection de plusieurs devis pour préparer une relance
- Message personnalisable et envoi via l’application e-mail de l’utilisateur
- Historique des relances avec confirmation d’envoi
- Sauvegarde locale dans le navigateur
- Thèmes clair et sombre automatiques

## Technologies

HTML, CSS et JavaScript, sans dépendance.

## Lancer le site

Ouvrir `index.html` dans un navigateur, ou servir le dossier en local :

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Puis ouvrir l’adresse locale affichée dans le terminal.

Les données du workspace sont stockées dans le `localStorage` du navigateur. Elles ne sont pas synchronisées entre les appareils.
