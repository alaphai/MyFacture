# MyFacture — starter kit

Application web personnelle de gestion de facturation.
Stack : React + Vite, Node.js + Express, MongoDB Atlas.

## Prérequis
- Node.js LTS et npm
- Git (facultatif)
- Un compte MongoDB Atlas

## Installation

### 1. Backend
```powershell
cd backend
Copy-Item .env.example .env
npm install
```
Modifiez `backend/.env` et renseignez `MONGODB_URI` et `JWT_SECRET`.
```powershell
npm run dev
```
API : http://localhost:5000 — santé : http://localhost:5000/api/health

### 2. Frontend
Dans un autre terminal :
```powershell
cd frontend
npm install
npm run dev
```
Ouvrez l'URL Vite affichée (habituellement http://localhost:5173).

## Structure
- `frontend/` : interface React.
- `backend/` : API Express et modèles Mongoose.
- `backend/src/models/` : modèles utilisateur, client, produit, facture.
- `backend/src/routes/` : routes API.

## API initiale
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/clients` (JWT requis)
- `POST /api/clients` (JWT requis)

Les montants sont stockés comme nombres décimaux en unités monétaires. Pour une application financière de production, il faudra privilégier des unités mineures entières (centimes) et définir précisément les règles d'arrondi par devise.

## Important
Ce dépôt est un socle pédagogique de démarrage, pas un logiciel prêt pour la production.
Avant tout usage réel : ajouter tests, validation complète, limitation de tentatives, vérification e-mail, sauvegardes, journalisation, gestion des erreurs, politique de confidentialité et revue de sécurité.
La fiscalité, les mentions obligatoires et la numérotation doivent être configurées selon le pays d'utilisation. Une facture ne doit pas être modifiée ou supprimée sans politique d'audit adaptée.
