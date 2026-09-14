# Scripts de Maintenance & Administration

Ce dossier regroupe les scripts utilitaires et d'administration pour la plateforme **Comptabilité SCF Algérien**.

## Scripts disponibles

### `create_superadmin.cjs`
Permet de créer ou de réinitialiser le compte Super Administrateur de la plateforme dans le fichier de base de données local `database.json`.
```bash
node scripts/create_superadmin.cjs
# ou via npm :
npm run admin:create-superadmin
```
