# Contexte Projet & Architecture

## Stack Technique
- **Langage principal :** Node.js / JavaScript (pas de Python)
- **Base de données :** PostgreSQL (port 5432)
- **Driver BDD :** `pg` (node-postgres)

## Règles de Sécurité & Exécution
1. Toujours utiliser des blocs `try/catch` avec transactions (`BEGIN`, `COMMIT`, `ROLLBACK`).
2. Appliquer un `statement_timeout: 300000` (5 min) sur le client PG.
3. Générer uniquement des scripts Node.js autonomes prêts à exécuter via `node <script>.js`.
4. Ne jamais exécuter de commandes destructives (`DROP`, `TRUNCATE`) sans validation.