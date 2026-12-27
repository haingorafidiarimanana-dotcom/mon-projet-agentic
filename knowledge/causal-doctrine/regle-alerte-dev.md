# Règle d'alerte dev — Confiance & Livraison (Causal Consulting / VoiceInsight)

## Posture de formulation
- En contexte technique (incident, retard, dette, CI/CD), ne pas citer de sources philosophiques ou spirituelles par leur nom.
- Utiliser une métaphore sobre d'ingénierie si besoin (ex. : voyant d'huile sur le tableau de bord, coupe-circuit, télémétrie).
- Garder la distinction factuelle : Vity qualifie l'incident système (ITIL), Tiana structure l'arbitrage (OSBD), les repères de Maister guident la cohérence.

## Protocole terrain dev (4 étapes)
1. **Signaler tôt avec 3 chiffres :** composant touché, impact estimé en heures/jours, option de repli (feature flag, scope réduit, report).
2. **Qualifier via Vity (ITIL) :** rattacher l'alerte à un problème système, d'environnement ou de dépendance, jamais à un individu.
3. **Arbitrer via Tiana (OSBD) :** demander un choix explicite au PO ou au management (périmètre, date ou renfort).
4. **Vérifier la boucle :** une action d'hygiène technique entre au backlog du sprint suivant ; sans trace de clôture, la confiance retombe au prochain incident.

## Garde-fous de confiance
- Règle de non-rétorsion : l'alerte de livraison alimente l'arbitrage et le post-mortem système, pas l'évaluation individuelle.
- SLA lisible : accusé de réception et créneau d'arbitrage annoncé clairement aux parties prenantes.
