This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

To use port 8080 locally, run `PORT=8080 npm run dev` (or
`PORT=8080 npm run start` after `npm run build`), then open
[http://localhost:8080](http://localhost:8080).

The Causal Consulting banner, square logo and app icon in `public/` are
derived from the supplied visual identity image. They are used respectively
in the header, the empty conversation screen and the application metadata.

## Fournisseur du chat

Le chat utilise Ollama par défaut, y compris en production, sans bascule
automatique vers un fournisseur distant. Dans `.env.local`, configurez par exemple :

```dotenv
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b
```

Le modèle doit être installé et le serveur Ollama accessible depuis Next.js.
Le chat attend jusqu'à 10 minutes la réponse d'Ollama ; sur une machine lente,
les réponses longues peuvent prendre plusieurs minutes. La plateforme
d'hébergement ou un proxy peut imposer un délai inférieur.
Une adresse réseau telle que `http://192.168.30.102:11434` peut aussi être
utilisée : dans ce cas, les messages sont envoyés à cette machine, et non
nécessairement à la machine locale. Vérifiez la sécurité du réseau.

Pour utiliser Gemini à la place, définissez explicitement
`LLM_PROVIDER=gemini`, `GEMINI_API_KEY` et, facultativement, `GEMINI_MODEL`.
Sans modèle indiqué, Gemini utilise la liste de modèles de secours existante.
Redémarrez Next.js après modification des variables. Ce choix concerne le chat ;
la validation facultative de `/api/orchestrate` conserve son comportement actuel.

### Doctrine causale et modèle Ollama

Pour Ollama, le chat lit à chaque requête les fichiers Markdown directement dans
`knowledge/causal-doctrine/` et les transmet dans le message système. Ajoutez-y
vos exports NotebookLM de confiance : ils sont pris en compte sans redémarrage
local. Une doctrine absente, vide ou illisible provoque une erreur explicite.
La taille totale des documents doit rester compatible avec la fenêtre de contexte
du modèle ; une doctrine volumineuse augmente également le temps de réponse.
En déploiement, incluez ces fichiers dans l'application et redéployez après
modification si le système de fichiers est immuable.

Pour créer et utiliser le modèle Ollama dédié :

```bash
ollama create causal-tiana -f Modelfile.causal
```

Puis définissez `OLLAMA_MODEL=causal-tiana` dans `.env.local` et redémarrez
Next.js. Le Modelfile fournit des consignes de base pour l'utilisation directe
du modèle ; dans VoiceInsight, le message système est reconstruit avec les
documents Markdown à chaque requête. Le fournisseur Gemini reste inchangé.

Pour vérifier le routage, envoyez un message **non sensible** depuis le chat,
puis examinez la réponse de `/api/chat` dans l'onglet Réseau du navigateur :
elle indique `"provider": "ollama"` en cas de succès. `ollama ps` affiche
également les modèles chargés ; les journaux du serveur Ollama permettent de
confirmer la réception de la requête.

Exécutez les tests ciblés avec `node --test scripts/chat-llm.test.cjs`.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
