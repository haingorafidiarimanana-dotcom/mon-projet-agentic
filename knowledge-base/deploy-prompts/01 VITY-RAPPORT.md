📌 RAPPORT LABO VITY — ACCORD & STABILISATION (22/09/2026)

Contexte : l'analyse des temps de réponse (88s, 59s, 58s) explique l'erreur "Réponse invalide" côté front‑end : le client HTTP du composant VITY/Next.js subit un timeout (souvent ~30s) avant la fin des retries côté serveur, d'où le rejet même si le serveur répond ensuite 200.

1. PROMPTS & PROTOCOLE ITIL
   • Validation des prompts de démarrage (Stack Cluster / MPN) et d'exécution Feuille 1 pour l'agent VITY.  
   • Refonte du contrôle qualité de la base `itil_incidents_db` sur Megatrend (192.168.30.102:5432).

2. INFRASTRUCTURE & RÉSEAU
   • Résolution du conflit de répertoire : recalage des travaux sur le repo `mon-projet-agentic`.  
   • Correction du binding Next.js sur 0.0.0.0:3000 (accès IP cluster 192.168.30.100 OK).  
   • Ajout de `allowedDevOrigins` pour stabiliser Turbopack/HMR à distance.  
   • Test de connectivité PostgreSQL / Megatrend via netcat/node validé.

3. DÉPANNAGE VITY API (`app/api/chat/route.ts`)
   • Implémentation de `fetchWithRetry` pour intercepter et re-tenter automatiquement les erreurs 429, 500, 502, 503, 504.  
   • Migration du SDK vers le modèle préconisé (`gemini-3.6-flash`).  
   • Normalisation du payload JSON d'erreur et des clés d'extraction (`message`, `prompt`, `content`, `text`).

4. POINTS EN SUSPENS POUR DEMAIN (À REPRENDRE)
   • Timeout UI : régler le timeout fetch côté front-end (actuellement bloqué à 30s alors que les retries API prennent ~50-80s lors des pics de charge).  
   • Composant Markdown : intégrer `react-markdown` pour rendre le texte structuré au lieu des caractères échappés.  
   • Batterie de qualification Feuille 1 : exécution finale des tests sur les tickets #3 et #4.

Notes finales : grosse progression — cluster OK, BDD OK, API VITY résiliente aux pics. Prochaine tâche prioritaire : aligner le timeout UI pour laisser le retry serveur terminer et rendre correctement la réponse.
```// filepath: /Users/tiana/Developer/mon-projet-agentic/knowledge-base/2026-09-22-VITY-RAPPORT.md
📌 RAPPORT LABO VITY — ACCORD & STABILISATION (22/09/2026)

Contexte : l'analyse des temps de réponse (88s, 59s, 58s) explique l'erreur "Réponse invalide" côté front‑end : le client HTTP du composant VITY/Next.js subit un timeout (souvent ~30s) avant la fin des retries côté serveur, d'où le rejet même si le serveur répond ensuite 200.

1. PROMPTS & PROTOCOLE ITIL
   • Validation des prompts de démarrage (Stack Cluster / MPN) et d'exécution Feuille 1 pour l'agent VITY.  
   • Refonte du contrôle qualité de la base `itil_incidents_db` sur Megatrend (192.168.30.102:5432).

2. INFRASTRUCTURE & RÉSEAU
   • Résolution du conflit de répertoire : recalage des travaux sur le repo `mon-projet-agentic`.  
   • Correction du binding Next.js sur 0.0.0.0:3000 (accès IP cluster 192.168.30.100 OK).  
   • Ajout de `allowedDevOrigins` pour stabiliser Turbopack/HMR à distance.  
   • Test de connectivité PostgreSQL / Megatrend via netcat/node validé.

3. DÉPANNAGE VITY API (`app/api/chat/route.ts`)
   • Implémentation de `fetchWithRetry` pour intercepter et re-tenter automatiquement les erreurs 429, 500, 502, 503, 504.  
   • Migration du SDK vers le modèle préconisé (`gemini-3.6-flash`).  
   • Normalisation du payload JSON d'erreur et des clés d'extraction (`message`, `prompt`, `content`, `text`).

4. POINTS EN SUSPENS POUR DEMAIN (À REPRENDRE)
   • Timeout UI : régler le timeout fetch côté front-end (actuellement bloqué à 30s alors que les retries API prennent ~50-80s lors des pics de charge).  
   • Composant Markdown : intégrer `react-markdown` pour rendre le texte structuré au lieu des caractères échappés.  
   • Batterie de qualification Feuille 1 : exécution finale des tests sur les tickets #3 et #4.

Notes finales : grosse progression — cluster OK, BDD OK, API VITY résiliente aux pics. Prochaine tâche prioritaire : aligner le timeout UI pour laisser le retry serveur terminer et rendre correctement la réponse.