import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const knowledgeDir = join(root, "knowledge");
const outDir = join(root, "functions", "_shared");
mkdirSync(outDir, { recursive: true });

const systemPrompt = readFileSync(
  join(knowledgeDir, "AIRPAD_Prompt_Systeme.txt"),
  "utf8"
);
const synthese = readFileSync(join(knowledgeDir, "AIRPAD_Synthese.md"), "utf8");
const faq = JSON.parse(
  readFileSync(join(knowledgeDir, "AIRPAD_Chatbot.json"), "utf8")
);

const faqBlock = faq
  .map((item) => {
    const variants =
      Array.isArray(item.variantes) && item.variantes.length
        ? `\nVariantes: ${item.variantes.join(" | ")}`
        : "";
    const redirect = item.redirection
      ? `\nRedirection: ${item.redirection}`
      : "";
    return `### ${item.id} — ${item.theme}\nQ: ${item.question}${variants}\nR: ${item.reponse}${redirect}`;
  })
  .join("\n\n");

const bundled = `${systemPrompt.trim()}

---
BASE DE CONNAISSANCES — SYNTHÈSE MÉTIER
---
${synthese.trim()}

---
FAQ VALIDÉE (prioritaire pour les réponses factuelles)
---
${faqBlock}

---
Consignes d'exécution supplémentaires
- Si le message utilisateur est hors sujet AIRPAD, réponds brièvement et propose de l'aide sur le padel / réservations / cours.
- Formate les liens en URL complètes.
- Réponds en Markdown léger (listes, gras) sans blocs de code sauf nécessité.
`;

const file = `// Auto-generated from knowledge/ — run: npm run build:knowledge
export const SYSTEM_PROMPT = ${JSON.stringify(bundled)};
`;

writeFileSync(join(outDir, "knowledge.js"), file);
console.log(
  `Wrote functions/_shared/knowledge.js (${Buffer.byteLength(file)} bytes)`
);
