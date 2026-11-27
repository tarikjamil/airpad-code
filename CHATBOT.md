# AIRPAD Chatbot (Cloudflare Pages)

Assistant sitewide alimenté par le pack `knowledge/` (prompt, synthèse, FAQ).

## Architecture

| Pièce | Emplacement |
| --- | --- |
| Assets | `public/` → `https://airpad-code.pages.dev` |
| Widget | `public/chatbot.js` + `public/chatbot.css` |
| API | `POST /api/chat` → `functions/api/chat.js` |
| Connaissance source | `knowledge/` |
| Bundle runtime | `functions/_shared/knowledge.js` (`npm run build:knowledge`) |

## Déploiement (une fois)

```bash
npm install
npx wrangler login
npm run build:knowledge

# Créer le projet Pages si besoin (dashboard Cloudflare ou premier deploy)
npm run deploy

# Secret OpenAI (une fois)
npx wrangler pages secret put OPENAI_API_KEY --project-name=airpad-code
```

Optionnel : variable `OPENAI_MODEL` (défaut `gpt-4o-mini` dans `wrangler.toml`).

## Webflow

Le site doit charger :

```html
<link rel="stylesheet" href="https://airpad-code.pages.dev/style.css">
<script src="https://airpad-code.pages.dev/script.js"></script>
```

(`script.js` charge ensuite le chatbot automatiquement.)

Après changement d’URLs dans le custom code Webflow : publier le site (staging d’abord).

## Test local

```bash
export OPENAI_API_KEY=sk-...
npm run dev
```

## Recette

Exécuter `knowledge/AIRPAD_Scenarios_de_test.md` (T01–T45) avant validation métier.

## Mise à jour des connaissances

1. Éditer `knowledge/`
2. `npm run build:knowledge`
3. `npm run deploy`
