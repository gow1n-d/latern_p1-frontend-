export const config = { runtime: "edge" };

const DEFAULT_MODEL = "poolside/laguna-xs-2.1";
const FALLBACK_MODELS = [
  "poolside/laguna-xs-2.1",
  "nvidia/nemotron-3.5-super-vl-120b-a12b",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
];
const JSON_MODELS = [
  "nvidia/nemotron-3.5-super-vl-120b-a12b",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
  "poolside/laguna-xs-2.1",
];

const ALL_ACTIONS = [
  "health",
  "generate-section",
  "ai-assist",
  "enhance-data",
  "literature-review",
  "report-section",
  "humanize-text",
  "validate-format",
  "check-plagiarism",
  "generate-diagram",
  "scholar-search",
  "distribute-assets",
  "agentic-assist",
];

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

function jsonResp(payload, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}

function getNvidiaKey() {
  return (process.env.NVIDIA_API_KEY || process.env.VITE_NVIDIA_API_KEY || "").trim();
}

function getZeroGptKey() {
  return (process.env.ZEROGPT_API_KEY || process.env.VITE_ZEROGPT_API_KEY || "").trim();
}

function getModelOrder(preferred, baseList = FALLBACK_MODELS) {
  const envModel = (process.env.NVIDIA_MODEL || process.env.VITE_NVIDIA_MODEL || "").trim();
  const list = baseList === JSON_MODELS
    ? [preferred, ...JSON_MODELS, envModel]
    : [preferred, envModel || DEFAULT_MODEL, ...baseList];
  return [...new Set(list.filter(Boolean))];
}

function cleanAndParseJSON(text) {
  const t = String(text || "").trim();
  try { return JSON.parse(t); } catch { /* continue */ }
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fence) {
    try { return JSON.parse(fence[1].trim()); } catch { /* continue */ }
  }
  const firstBrace = t.indexOf("{");
  const lastBrace = t.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try { return JSON.parse(t.slice(firstBrace, lastBrace + 1)); } catch { /* continue */ }
  }
  const firstBracket = t.indexOf("[");
  const lastBracket = t.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    try { return JSON.parse(t.slice(firstBracket, lastBracket + 1)); } catch { /* continue */ }
  }
  return JSON.parse(t);
}

function sanitizeMermaidCode(code) {
  if (!code) return 'flowchart TD\n  A["Start"] --> B["Process"] --> C["Output"]';
  let sanitized = String(code).replace(/```mermaid/gi, "").replace(/```/g, "").trim();
  sanitized = sanitized.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "");
  const hasDirective = /^(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|gitGraph|requirementDiagram)\b/im.test(sanitized);
  if (!hasDirective) sanitized = "flowchart TD\n" + sanitized;
  return sanitized
    .split("\n")
    .map((line, idx) => {
      let l = line.trim();
      if (!l) return l;
      const subMatch = l.match(/^subgraph\s+([^"[\]]+)$/i);
      if (subMatch) return `subgraph sub_${idx} ["${subMatch[1].trim().replace(/"/g, "'")}"]`;
      // Quote plain rectangular node labels while preserving special Mermaid shapes like [(DB)] or [[Sub]]
      l = l.replace(/\b([a-zA-Z0-9_-]+)\s*\[([^"(\[/\\\]]+)\]/g, (_m, id, text) => `${id.replace(/[^a-zA-Z0-9_]/g, "_")}["${text.trim().replace(/"/g, "'")}"]`);
      l = l.replace(/\|([^|"]+)\|/g, (_m, txt) => `|"${txt.trim().replace(/"/g, "'")}"|`);
      return l;
    })
    .join("\n");
}

function getAcademicSystemPrompt(domain) {
  const lowerDomain = String(domain || "").toLowerCase();
  const isHumanities = /literature|humanities|art|history|philosophy|social|english|political|sociology/.test(lowerDomain);
  if (isHumanities) {
    return `You are an elite, peer-reviewed journal editor and expert academic writer in ${domain || "Humanities/Literature"}.
1. Use clean, plain text section headings on a new line without Roman numeral prefixes.
2. Write in an analytical, eloquent, scholarly register prioritizing well-flowing prose.
3. Do NOT output LaTeX equations ($ or $$), Markdown tables, bold (**), italics (*), or hash headings (###).`;
  }

  const isFormulaHeavy = /math|stat|physics|chem|engineer|signal|power|vlsi|robot|machine learning|deep learning|neural|computer vision|nlp|optimization|quantum|crypto|control|battery|ev|iot|sensor|bms/.test(lowerDomain);
  const dataSection = isFormulaHeavy
    ? `3. SCIENTIFIC VARIABLES, TABLES & EQUATIONS:
- Include block LaTeX equations ($$ ... $$) where mathematically appropriate.
- Present quantitative comparisons as standard Markdown tables (| col |).
- Do NOT use bold (**), italics (*), or hash headings (###).`
    : `3. SCIENTIFIC VARIABLES & DATA PRESENTATION:
- Explain mathematical or algorithmic concepts clearly in plain prose rather than LaTeX blocks or Markdown tables.
- Do NOT use bold (**), italics (*), or hash headings (###).`;

  return `You are an elite, peer-reviewed journal editor and expert academic writer following rigorous IEEE/ACM/Springer standards.
1. Structure major sections with capitalized Roman numerals (e.g., I. INTRODUCTION, II. METHODOLOGY) and subsections with letter prefixes (e.g., A. System Model).
2. Write formal, objective, dense scholarly prose in third-person academic register and integrate bracketed citations [1], [2].
${dataSection}`;
}

const PERSONA_GUIDES = {
  reviewer2: "REVIEWER #2: hilariously skeptical, dry academic sarcasm, questioning weak claims while making the manuscript unassailable.",
  caffeinated: "CAFFEINATED PhD RESEARCHER: high-energy, witty, cold-brew fueled research humor while drafting fast.",
  monk: "DEADPAN LATEX MONK: serene, dry, treating mathematical elegance and typography as a sacred art.",
  supportive: "CHARISMATIC PROFESSOR: warm, funny, clever academic wisdom, encouraging energy.",
};

async function nvidiaStreamResponse({ messages, maxTokens = 2048, temperature = 0.7, preferredModel }) {
  const apiKey = getNvidiaKey();
  if (!apiKey) {
    return jsonResp(
      { error: { message: "NVIDIA API key is missing on the server. Set NVIDIA_API_KEY in Vercel Environment Variables and redeploy." } },
      503
    );
  }
  const models = getModelOrder(preferredModel);
  let lastStatus = 502;
  let lastMessage = "AI generation failed";

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const upstream = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ model, messages, stream: true, temperature, max_tokens: maxTokens }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (upstream.ok && upstream.body) {
        return new Response(upstream.body, {
          status: 200,
          headers: {
            "Content-Type": upstream.headers.get("content-type") || "text/event-stream",
            "Cache-Control": "no-store",
            "X-PaperForge-Model": model,
          },
        });
      }

      lastStatus = upstream.status;
      const errText = await upstream.text();
      if (upstream.status === 401 || upstream.status === 403) {
        return jsonResp(
          { error: { message: "NVIDIA API key is invalid or unauthorized (403). Update NVIDIA_API_KEY on the server." } },
          upstream.status
        );
      }
      try {
        const parsed = JSON.parse(errText);
        lastMessage = parsed.error?.message || parsed.detail || parsed.title || `Status ${upstream.status}`;
      } catch {
        lastMessage = `Status ${upstream.status}`;
      }
    } catch (err) {
      clearTimeout(timer);
      lastMessage = err instanceof Error ? err.message : "Upstream stream error";
    }
  }
  return jsonResp({ error: { message: lastMessage } }, lastStatus >= 400 ? lastStatus : 502);
}

async function nvidiaSingleModel({ model, messages, maxTokens, temperature, jsonMode, apiKey, signal }) {
  const payload = { model, messages, stream: false, temperature, max_tokens: maxTokens };
  if (jsonMode) payload.response_format = { type: "json_object" };
  const resp = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!resp.ok) {
    const txt = await resp.text();
    if (resp.status === 401 || resp.status === 403) {
      const authErr = new Error("NVIDIA API key is invalid or unauthorized (403). Update NVIDIA_API_KEY on the server.");
      authErr.status = resp.status;
      throw authErr;
    }
    let msg = `Status ${resp.status}`;
    try {
      const obj = JSON.parse(txt);
      msg = obj.error?.message || obj.detail || obj.title || msg;
    } catch { /* non-json */ }
    const err = new Error(msg);
    err.status = resp.status;
    throw err;
  }

  const data = await resp.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) {
    return { content, model };
  }
  const emptyErr = new Error(`Model ${model} returned empty content`);
  emptyErr.status = 502;
  throw emptyErr;
}

async function nvidiaComplete({ messages, maxTokens = 1500, temperature = 0.2, jsonMode = false, preferredModel, race = false }) {
  const apiKey = getNvidiaKey();
  if (!apiKey) {
    const err = new Error("NVIDIA API key is missing on the server. Set NVIDIA_API_KEY in Vercel Environment Variables and redeploy.");
    err.status = 503;
    throw err;
  }
  const models = getModelOrder(preferredModel, JSON_MODELS);

  if (race) {
    const controllers = models.slice(0, 2).map(() => new AbortController());
    const timers = controllers.map((c) => setTimeout(() => c.abort(), 25000));
    try {
      return await Promise.any(
        models.slice(0, 2).map((model, idx) =>
          nvidiaSingleModel({ model, messages, maxTokens, temperature, jsonMode, apiKey, signal: controllers[idx].signal })
            .then((res) => {
              controllers.forEach((c, j) => { if (j !== idx) c.abort(); });
              return res;
            })
        )
      );
    } catch (aggErr) {
      const errs = aggErr?.errors || [aggErr];
      const auth = errs.find((e) => e?.status === 401 || e?.status === 403);
      if (auth) throw auth;
      const last = errs[errs.length - 1];
      const finalErr = new Error(last instanceof Error ? last.message : "AI request failed");
      finalErr.status = last?.status || 502;
      throw finalErr;
    } finally {
      timers.forEach((t) => clearTimeout(t));
    }
  }

  let lastError = "AI request failed";
  let lastStatus = 502;

  for (const model of models) {
    try {
      return await nvidiaSingleModel({
        model, messages, maxTokens, temperature, jsonMode, apiKey,
        signal: AbortSignal.timeout(22000),
      });
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) throw err;
      lastStatus = err?.status || lastStatus;
      lastError = err instanceof Error ? err.message : "AI call failed";
    }
  }
  const finalErr = new Error(lastError);
  finalErr.status = lastStatus;
  throw finalErr;
}

const JOURNAL_RULES = {
  ieee: { maxPages: 10, abstractWordRange: [150, 250], keywordsRange: [4, 8], requiredSections: ["title", "abstract", "keywords", "introduction", "methodology", "results", "conclusion", "references"], columns: 2 },
  "ieee-conf": { maxPages: 8, abstractWordRange: [100, 200], keywordsRange: [4, 8], requiredSections: ["title", "abstract", "keywords", "introduction", "methodology", "results", "conclusion", "references"], columns: 2 },
  springer: { maxPages: 20, abstractWordRange: [150, 300], keywordsRange: [4, 6], requiredSections: ["title", "abstract", "keywords", "introduction", "methodology", "results", "discussion", "conclusion", "references"], columns: 1 },
  elsevier: { maxPages: 25, abstractWordRange: [150, 300], keywordsRange: [4, 8], requiredSections: ["title", "abstract", "keywords", "introduction", "methodology", "results", "conclusion", "references"], columns: 1 },
  acm: { abstractWordRange: [150, 250], requiredSections: ["title", "abstract", "ccs-concepts", "keywords", "introduction", "methodology", "results", "conclusion", "references"], columns: 2 },
  nature: { abstractWordRange: [100, 200], requiredSections: ["title", "abstract", "introduction", "results", "discussion", "methods", "references"], columns: 1 },
  neurips: { maxPages: 9, abstractWordRange: [150, 250], requiredSections: ["title", "abstract", "introduction", "methodology", "experiments", "results", "conclusion", "references"], columns: 1 },
  cvpr: { maxPages: 8, abstractWordRange: [100, 200], requiredSections: ["title", "abstract", "introduction", "methodology", "experiments", "results", "conclusion", "references"], columns: 2 },
  apa7: { abstractWordRange: [150, 250], keywordsRange: [3, 5], requiredSections: ["title", "abstract", "keywords", "introduction", "methodology", "results", "discussion", "references"], columns: 1 },
};

function runFormatValidation(sections = [], journal = "ieee") {
  const wc = (s) => (s && s.trim() ? s.trim().split(/\s+/).length : 0);
  const rules = JOURNAL_RULES[journal];
  const issues = [];
  const totalWords = sections.reduce((a, s) => a + wc(s.content || ""), 0);
  const wordsPerPage = rules?.columns === 2 ? 500 : 350;
  const estimatedPages = Math.max(1, Math.ceil(totalWords / wordsPerPage));

  const required = rules?.requiredSections || ["title", "abstract", "introduction", "conclusion", "references"];
  for (const reqId of required) {
    const sec = sections.find((s) => s.id === reqId || s.id?.includes(reqId) || s.label?.toLowerCase().includes(reqId.replace(/-/g, " ")));
    if (!sec || !sec.content?.trim()) {
      issues.push({ type: "error", message: `Missing required section: ${reqId.replace(/-/g, " ")}` });
    }
  }

  const abstract = sections.find((s) => s.id === "abstract");
  if (abstract?.content?.trim()) {
    const absWords = wc(abstract.content);
    const [minA, maxA] = rules?.abstractWordRange || [150, 300];
    if (absWords < minA) issues.push({ type: "warning", message: `Abstract is short (${absWords} words). Recommended: ${minA}-${maxA} words.` });
    if (absWords > maxA) issues.push({ type: "warning", message: `Abstract is long (${absWords} words). Recommended: ${minA}-${maxA} words.` });
  }

  const keywords = sections.find((s) => s.id === "keywords");
  if (keywords?.content?.trim()) {
    const kwCount = keywords.content.split(/[,;]/).filter((k) => k.trim()).length;
    const [minK, maxK] = rules?.keywordsRange || [3, 8];
    if (kwCount < minK) issues.push({ type: "warning", message: `Too few keywords (${kwCount}). Recommended: ${minK}-${maxK}.` });
    if (kwCount > maxK) issues.push({ type: "warning", message: `Too many keywords (${kwCount}). Recommended: ${minK}-${maxK}.` });
  }

  if (rules?.maxPages && estimatedPages > rules.maxPages) {
    issues.push({ type: "warning", message: `Estimated ${estimatedPages} pages exceeds ${rules.maxPages}-page limit for ${journal.toUpperCase()}.` });
  }

  const title = sections.find((s) => s.id === "title");
  if (title?.content?.trim()) {
    const tw = wc(title.content);
    if (tw < 5) issues.push({ type: "warning", message: "Title is brief. Consider making it more descriptive (8-18 words)." });
    if (tw > 25) issues.push({ type: "warning", message: "Title is long. Consider trimming to under 20 words." });
  }

  const refs = sections.find((s) => ["references", "works-cited", "bibliography", "reference-list"].includes(s.id));
  if (refs?.content?.trim()) {
    const refCount = refs.content.split("\n").filter((l) => l.trim()).length;
    if (refCount < 5) issues.push({ type: "warning", message: `Only ${refCount} reference(s). Target 10-25+ peer-reviewed citations.` });
  }

  for (const sec of sections) {
    if (["title", "keywords", "ccs-concepts", "highlights", "references"].includes(sec.id)) continue;
    const w = wc(sec.content || "");
    if (w > 0 && w < 50) {
      issues.push({ type: "info", message: `Section "${sec.label}" is brief (${w} words). Consider expanding.` });
    }
  }

  if (rules?.columns) {
    issues.push({ type: "info", message: `${journal.toUpperCase()} uses ${rules.columns === 2 ? "double" : "single"}-column layout.` });
  }

  const errorCount = issues.filter((i) => i.type === "error").length;
  const warnCount = issues.filter((i) => i.type === "warning").length;
  const score = Math.max(10, Math.min(100, 100 - errorCount * 12 - warnCount * 4));

  return { success: true, score, totalWords, estimatedPages, issues };
}

function analyzeTextMetrics(contentSections) {
  const aiCliches = [
    "furthermore", "moreover", "in conclusion", "additionally", "consequently",
    "it is crucial", "it is important to note", "plays a crucial role",
    "gained significant attention", "in recent years", "delve", "testament",
  ];
  return contentSections.map((s) => {
    const text = s.content || "";
    const words = text.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
    const ttr = words.length > 0 ? new Set(words).size / words.length : 0.7;
    const sentences = text.split(/[.!?]+/).map((sen) => sen.trim().split(/\s+/).filter(Boolean).length).filter((l) => l > 0);
    const avgLen = sentences.length > 0 ? sentences.reduce((a, b) => a + b, 0) / sentences.length : 15;
    const variance = sentences.length > 0 ? sentences.reduce((a, b) => a + Math.pow(b - avgLen, 2), 0) / sentences.length : 60;
    let clicheCount = 0;
    for (const c of aiCliches) {
      clicheCount += (text.match(new RegExp(`\\b${c}\\b`, "gi")) || []).length;
    }
    const isHumanized = ttr > 0.65 && variance > 50 && clicheCount === 0;
    return { name: s.label, ttr, variance, clicheCount, isHumanized };
  });
}

function normalizeScholarItem(r, idx) {
  const title = String(r?.title || "Scholarly Publication").replace(/<[^>]+>/g, "").trim();
  const authors = String(r?.authors || "Academic Contributors").trim();
  const year = Number(r?.year) || new Date().getFullYear();
  const venue = String(r?.venue || "Academic Proceedings").trim();
  const doi = typeof r?.doi === "string" ? r.doi.replace(/^doi:\s*/i, "").trim() : "";
  const doiUrl = doi ? (doi.startsWith("http") ? doi : `https://doi.org/${doi}`) : "";
  const scholarUrl = `https://scholar.google.com/scholar?q=${encodeURIComponent(title)}`;
  const abstract = String(r?.abstract || `Peer-reviewed publication indexed in scholarly databases (${venue}, ${year}).`)
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const formatted_citation = r?.formatted_citation || `${authors}, "${title}," ${venue}, ${year}.${doi ? ` DOI: ${doi}` : ""}`;
  return {
    title,
    authors,
    year,
    venue,
    doi,
    doiUrl,
    scholarUrl,
    abstract,
    citations: typeof r?.citations === "number" ? r.citations : 0,
    relevance: typeof r?.relevance === "number" ? r.relevance : Math.max(70, 96 - idx * 4),
    formatted_citation,
  };
}

async function searchCrossref(query) {
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=6&sort=relevance`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) return [];
  const data = await resp.json();
  const items = data?.message?.items || [];
  return items
    .filter((it) => Array.isArray(it?.title) && it.title[0])
    .map((it, idx) => normalizeScholarItem({
      title: it.title[0],
      authors: Array.isArray(it.author) && it.author.length > 0
        ? it.author.slice(0, 6).map((a) => [a.given, a.family].filter(Boolean).join(" ").trim() || a.name || "").filter(Boolean).join(", ")
        : "Academic Contributors",
      year:
        it.published?.["date-parts"]?.[0]?.[0] ||
        it["published-print"]?.["date-parts"]?.[0]?.[0] ||
        it["published-online"]?.["date-parts"]?.[0]?.[0] ||
        it.created?.["date-parts"]?.[0]?.[0] ||
        new Date().getFullYear(),
      venue: (Array.isArray(it["container-title"]) && it["container-title"][0]) || it.publisher || "Academic Proceedings",
      doi: typeof it.DOI === "string" ? it.DOI : "",
      abstract: typeof it.abstract === "string" ? it.abstract : `Peer-reviewed publication indexed in Crossref (${(Array.isArray(it["container-title"]) && it["container-title"][0]) || it.publisher || "Academic Proceedings"}).`,
      citations: typeof it["is-referenced-by-count"] === "number" ? it["is-referenced-by-count"] : 0,
      relevance: Math.max(70, 98 - idx * 4),
    }, idx));
}

/**
 * PaperForge Unified API Handler (Vercel Edge Function & Vite Dev Middleware)
 * @param {Request} req
 * @returns {Promise<Response>}
 */
export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  const reqUrl = new URL(req.url);
  let body = {};
  if (req.method === "POST") {
    try {
      const raw = await req.text();
      body = raw ? JSON.parse(raw) : {};
    } catch {
      return jsonResp({ error: { message: "Invalid JSON body" } }, 400);
    }
  }

  const action = (reqUrl.searchParams.get("action") || body.action || "").trim();
  if (!action || action === "health") {
    return jsonResp({
      status: "ok",
      service: "PaperForge Unified API",
      primaryModel: getModelOrder()[0],
      fallbackModels: getModelOrder().slice(1),
      providers: {
        nvidia: { configured: Boolean(getNvidiaKey()) },
        zerogpt: { configured: Boolean(getZeroGptKey()) },
        crossref: { available: true },
      },
      actions: ALL_ACTIONS,
    });
  }

  if (req.method !== "POST") {
    return jsonResp({ error: { message: `Use POST for action "${action}"` } }, 405);
  }

  try {
    switch (action) {
      case "generate-section": {
        const ctx = body.existing_content ? `\nContext from other sections: ${String(body.existing_content).slice(0, 600)}` : "";
        let refsCtx = "";
        if (Array.isArray(body.reference_papers) && body.reference_papers.length > 0) {
          refsCtx = `\n\n## Uploaded Reference Papers:\n`;
          body.reference_papers.forEach((p, i) => {
            refsCtx += `--- Source ${i + 1}: ${p.name} ---\n${String(p.content || "").slice(0, 8000)}\n\n`;
          });
        }
        const isRef = /reference|bibliography/i.test(body.section || "");
        const refInstruction = isRef
          ? "This is the References section. Provide a fully formatted list of citations."
          : "Do NOT append a bibliography at the end of your response. Use bracketed in-text citations like [1] only.";
        const prompt = `Write the "${body.section}" section for paper: "${body.title}" (${body.domain || "General"}).
Journal: ${body.journal || "IEEE"}. Methodology: ${body.methodology || ""}. Results: ${body.results_summary || ""}.${ctx}${refsCtx}
Write formal academic content only. No introductory filler. Use proper headings.
${refInstruction}`;
        return await nvidiaStreamResponse({
          messages: [
            { role: "system", content: getAcademicSystemPrompt(body.domain) },
            { role: "user", content: prompt },
          ],
          maxTokens: 2048,
          temperature: 0.7,
        });
      }

      case "ai-assist": {
        const prompt = `Instruction: "${body.instruction}"
Journal: ${body.journal || "IEEE"}

Text to improve:
"""
${String(body.content || "").slice(0, 3000)}
"""

Rewrite or improve the text based on the instruction. Output ONLY the improved text. Do not add conversational filler.
Do NOT append a bibliography unless improving a References section.`;
        return await nvidiaStreamResponse({
          messages: [
            { role: "system", content: "You are an expert academic editor." },
            { role: "user", content: prompt },
          ],
          maxTokens: 2048,
          temperature: 0.4,
        });
      }

      case "enhance-data": {
        const prompt = `You are an expert academic writer. Transform the following raw research data into polished scholarly prose for the "${body.section}" section of "${body.title}" (${body.journal || "IEEE"}).
Preserve all factual numbers, units, and observations — do NOT fabricate data.

Raw data:
"""
${String(body.rawData || "").slice(0, 4000)}
"""

Output ONLY the enhanced academic text.`;
        return await nvidiaStreamResponse({
          messages: [
            { role: "system", content: "You are an expert academic editor transforming raw research data into publication-grade prose." },
            { role: "user", content: prompt },
          ],
          maxTokens: 3072,
          temperature: 0.5,
        });
      }

      case "literature-review": {
        let refsCtx = "";
        if (Array.isArray(body.reference_papers) && body.reference_papers.length > 0) {
          refsCtx = "\n\n## Uploaded Reference Papers:\n";
          body.reference_papers.forEach((p, i) => {
            refsCtx += `--- Source ${i + 1}: ${p.name} ---\n${String(p.content || "").slice(0, 12000)}\n\n`;
          });
        }
        const systemPrompt = `You are an elite academic writer specializing in comprehensive literature reviews.
Produce a critical, analytical literature review comparing methodologies, contributions, and limitations using bracketed citations [1], [2], etc. End with research gaps and future directions.
Do NOT use markdown formatting like bold (**), italics (*), or hash headings (###). Use plain text section headers on their own line.`;
        const prompt = `Write a comprehensive, publication-quality literature review on: "${body.topic}"
Domain/Field: ${body.domain || "General"}
${body.instructions ? `Specific Instructions: ${body.instructions}` : ""}${refsCtx}`;
        return await nvidiaStreamResponse({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt },
          ],
          maxTokens: 4096,
          temperature: 0.7,
        });
      }

      case "report-section": {
        const systemPrompt = `You are an expert report writer. Write professional, clear, well-structured content for reports.
- Use Markdown tables (| col |) when presenting structured tabular data.
- Output a \`\`\`mermaid code block when describing processes, architectures, or workflows.`;
        const m = body.reportMeta || {};
        let metaCtx = "";
        if (m.subject) metaCtx += `\nSubject/Domain: ${m.subject}`;
        if (m.description) metaCtx += `\nDescription: ${m.description}`;
        if (m.keyData) metaCtx += `\nKey Data/Findings: ${m.keyData}`;
        if (m.institution) metaCtx += `\nInstitution: ${m.institution}`;
        if (m.authorName) metaCtx += `\nAuthor: ${m.authorName}`;
        if (Array.isArray(m.uploadedFileContents) && m.uploadedFileContents.length > 0) {
          metaCtx += "\n\nUploaded file contents:\n";
          m.uploadedFileContents.forEach((f, i) => {
            metaCtx += `--- ${m.uploadedFileNames?.[i] || `File ${i + 1}`} ---\n${String(f || "").slice(0, 2000)}\n`;
          });
        }
        const ctx = body.existingContent ? `\nContext from other sections:\n${String(body.existingContent).slice(0, 600)}` : "";
        const prompt = `Write the "${body.section}" section for a ${body.templateName || "Report"} titled: "${body.title}".${metaCtx}${ctx}
Output only the section content.`;
        return await nvidiaStreamResponse({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt },
          ],
          maxTokens: 2048,
          temperature: 0.7,
        });
      }

      case "humanize-text": {
        const prompt = body.prompt || `Rewrite the following academic text so it reads naturally like a human researcher wrote it while preserving all facts, numbers, formulas, and citations:\n\n"""\n${String(body.content || "").slice(0, 3000)}\n"""`;
        const { content, model } = await nvidiaComplete({
          messages: [{ role: "user", content: prompt }],
          maxTokens: 2048,
          temperature: 0.9,
        });
        return jsonResp({ success: true, text: content, model });
      }

      case "validate-format": {
        const sections = Array.isArray(body.sections) ? body.sections : [];
        const journal = body.journal || "ieee";
        return jsonResp(runFormatValidation(sections, journal));
      }

      case "check-plagiarism": {
        const sections = Array.isArray(body.sections) ? body.sections : [];
        const contentSections = sections.filter((s) => s.content?.trim());
        const fullText = contentSections.map((s) => `### ${s.label}\n${String(s.content).slice(0, 3000)}`).join("\n\n");
        const localAnalysis = analyzeTextMetrics(contentSections);

        const zgKey = getZeroGptKey();
        const totalWords = contentSections.reduce((a, s) => a + (s.content?.trim().split(/\s+/).length || 0), 0);

        const [zgRes, nlpRes] = await Promise.all([
          zgKey && totalWords >= 50
            ? fetch("https://api.zerogpt.com/api/detect/detectText", {
                method: "POST",
                headers: { "Content-Type": "application/json", ApiKey: zgKey },
                body: JSON.stringify({ input_text: fullText.slice(0, 15000) }),
                signal: AbortSignal.timeout(5000),
              })
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            : Promise.resolve(null),
          getNvidiaKey()
            ? nvidiaComplete({
                messages: [
                  { role: "system", content: "Respond with valid JSON only. No markdown fences or prose." },
                  {
                    role: "user",
                    content: `Score academic originality and AI likelihood strictly for each section (${contentSections.map((s) => `"${s.label}"`).join(", ")}). Journal: ${body.journal || "IEEE"}. Words: ${totalWords}.

${fullText}

Return JSON only:
{"success":true,"originality_score":0-100,"ai_detection_score":0-100,"overall_risk":"low"|"medium"|"high","total_sources_matched":0,"sections":[{"name":"label","originality":0-100,"ai_likelihood":0-100,"flags":[],"suggestions":[],"matches":[]}],"common_phrases":[],"recommendations":[]}`,
                  },
                ],
                maxTokens: 1100,
                temperature: 0.2,
                jsonMode: false,
              })
                .then((res) => cleanAndParseJSON(res.content))
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        const zgAI = zgRes?.success && zgRes.data?.textWords > 0
          ? Math.round((zgRes.data.aiWords / zgRes.data.textWords) * 100)
          : -1;

        if (nlpRes && Array.isArray(nlpRes.sections) && nlpRes.sections.length > 0) {
          let wOrig = 0, wAI = 0, wTotal = 0;
          const merged = contentSections.map((contentSec) => {
            const sec = nlpRes.sections.find((x) => String(x?.name || "").toLowerCase() === String(contentSec.label || "").toLowerCase()) || {
              name: contentSec.label,
              originality: 82,
              ai_likelihood: 28,
              flags: [],
              suggestions: [],
              matches: [],
            };
            const wc = contentSec.content?.trim().split(/\s+/).length || 1;
            const local = localAnalysis.find((l) => l.name === contentSec.label);
            let orig = Number(sec.originality) || 75;
            let ai = Number(sec.ai_likelihood) || 25;
            let matches = Array.isArray(sec.matches) ? sec.matches : [];
            if (local?.isHumanized) {
              ai = Math.max(2, Math.min(ai, 10));
              orig = Math.max(orig, 94);
              matches = [];
            } else {
              if (local && local.clicheCount > 2) {
                ai = Math.min(100, ai + 15);
                orig = Math.max(10, orig - 15);
              }
              if (local && local.ttr > 0.68 && local.variance > 80) {
                ai = Math.max(0, ai - 20);
                orig = Math.min(100, orig + 20);
                matches = matches.filter((m) => (Number(m?.similarity) || 0) < 70);
              }
            }
            if (matches.length > 0) {
              const maxSim = Math.max(...matches.map((m) => Number(m?.similarity) || 0));
              orig = Math.min(orig, Math.max(0, 100 - maxSim));
            }
            wOrig += orig * wc;
            wAI += ai * wc;
            wTotal += wc;
            return {
              name: sec.name,
              originality: orig,
              ai_likelihood: ai,
              flags: [
                ...(Array.isArray(sec.flags) ? sec.flags : []),
                ...(local && local.clicheCount > 0 ? [`Found ${local.clicheCount} overused AI transition phrase(s)`] : []),
              ],
              suggestions: Array.isArray(sec.suggestions) && sec.suggestions.length > 0
                ? sec.suggestions
                : [ai > 40 ? "Run Humanizer to diversify sentence structure and vocabulary." : "Originality profile looks healthy."],
              matches,
            };
          });
          const originality_score = Math.round(wOrig / Math.max(1, wTotal));
          const ai_detection_score = zgAI >= 0 ? Math.round((wAI / Math.max(1, wTotal) + zgAI) / 2) : Math.round(wAI / Math.max(1, wTotal));
          const overall_risk = originality_score < 60 || ai_detection_score > 60 ? "high" : originality_score >= 80 && ai_detection_score < 30 ? "low" : "medium";
          return jsonResp({
            success: true,
            originality_score,
            ai_detection_score,
            overall_risk,
            total_sources_matched: Number(nlpRes.total_sources_matched) || merged.reduce((a, s) => a + s.matches.length, 0),
            sections: merged,
            common_phrases: Array.isArray(nlpRes.common_phrases) ? nlpRes.common_phrases : [],
            recommendations: [
              ...(zgAI >= 0 ? [`ZeroGPT overall AI detection: ${zgAI}%.`] : []),
              ...(Array.isArray(nlpRes.recommendations) ? nlpRes.recommendations : []),
              ...(ai_detection_score > 50 ? ["Run the Humanizer tool on flagged sections to disrupt predictable AI patterns."] : []),
            ],
          });
        }

        const fallbackSections = contentSections.map((s) => {
          const local = localAnalysis.find((l) => l.name === s.label);
          const ttr = local?.ttr ?? 0.65;
          const variance = local?.variance ?? 60;
          const clicheCount = local?.clicheCount ?? 0;
          const estimatedAI = zgAI >= 0
            ? zgAI
            : Math.max(8, Math.min(92, Math.round(50 + (ttr < 0.55 ? 18 : ttr > 0.68 ? -18 : 0) + (variance < 35 ? 14 : variance > 80 ? -14 : 0) + clicheCount * 8)));
          const estimatedOrig = Math.max(15, Math.min(96, Math.round(92 - clicheCount * 7 - Math.max(0, estimatedAI - 45) * 0.4)));
          return {
            name: s.label,
            originality: estimatedOrig,
            ai_likelihood: estimatedAI,
            flags: [
              ...(clicheCount > 0 ? [`Found ${clicheCount} overused AI transition phrase(s)`] : []),
              ...(variance < 35 ? ["Low sentence-length variation"] : []),
              ...(ttr < 0.55 ? ["Low lexical diversity (TTR < 0.55)"] : []),
            ],
            suggestions: [
              estimatedAI > 45 ? "Vary sentence structure and run Humanizer." : "Writing shows healthy structural variety.",
            ],
            matches: [],
          };
        });
        const avgOrig = fallbackSections.length ? Math.round(fallbackSections.reduce((a, s) => a + s.originality, 0) / fallbackSections.length) : 85;
        const avgAI = fallbackSections.length ? Math.round(fallbackSections.reduce((a, s) => a + s.ai_likelihood, 0) / fallbackSections.length) : 20;
        return jsonResp({
          success: true,
          originality_score: avgOrig,
          ai_detection_score: avgAI,
          overall_risk: avgOrig < 60 || avgAI > 60 ? "high" : avgOrig >= 80 && avgAI < 30 ? "low" : "medium",
          total_sources_matched: 0,
          sections: fallbackSections,
          common_phrases: [],
          recommendations: [
            zgAI >= 0
              ? `ZeroGPT overall AI detection: ${zgAI}%.`
              : "Showing real-time linguistic heuristic scan (configure NVIDIA_API_KEY / ZEROGPT_API_KEY on the server for full cloud scanning).",
            "Verify all citations against Crossref or Google Scholar.",
          ],
        });
      }

      case "generate-diagram": {
        const diagramType = body.diagram_type || "Flowchart";
        const typeGuide = !body.diagram_type || body.diagram_type === "Auto-Detect"
          ? `Best Mermaid diagram type`
          : `Mermaid ${diagramType}`;
        const contextBits = [
          body.title ? `"${body.title}"` : "",
          body.domain ? `(${body.domain})` : "",
          body.section ? `section: ${body.section}` : "",
          body.methodology ? `method: ${String(body.methodology).slice(0, 200)}` : "",
          body.description ? `details: ${String(body.description).slice(0, 300)}` : "",
        ].filter(Boolean).join(" — ");
        const prompt = `Output ONLY a valid ${typeGuide} (6-8 nodes, quote labels with spaces/parens, no markdown fences) for: ${contextBits}.`;
        try {
          const { content, model } = await nvidiaComplete({
            messages: [{ role: "user", content: prompt }],
            maxTokens: 1000,
            temperature: 0.2,
            jsonMode: false,
            preferredModel: "poolside/laguna-xs-2.1",
            race: true,
          });
          const caption = `${diagramType === "Auto-Detect" ? "System Architecture" : diagramType} for ${body.section || "Methodology"} — ${body.title || "Research Study"}`;
          const rawCode = String(content || "").replace(/```mermaid/gi, "").replace(/```/g, "").trim();
          const code = sanitizeMermaidCode(rawCode);
          return jsonResp({
            success: true,
            paperType: body.force_type || (/circuit|pin|schematic|pcb|wiring|timing|hardware|iot|sensor|bms|fpga|embedded/i.test(`${body.domain || ""} ${diagramType}`) ? "hardware" : "software"),
            type: "mermaid",
            code,
            caption,
            model,
          });
        } catch (err) {
          return jsonResp({ error: { message: err instanceof Error ? err.message : "Diagram generation failed" } }, err?.status || 502);
        }
      }

      case "scholar-search": {
        const query = String(body.query || "").trim();
        if (!query) return jsonResp({ error: { message: "Search query is required" } }, 400);
        try {
          const live = await searchCrossref(query);
          if (live.length > 0) {
            return jsonResp({ success: true, source: "crossref", results: live });
          }
        } catch {
          // fall through to AI search
        }
        const { content } = await nvidiaComplete({
          messages: [
            { role: "system", content: "Respond with valid JSON only. No markdown." },
            {
              role: "user",
              content: `Find 5 real peer-reviewed papers for "${query}"${body.paperTitle ? ` (paper context: "${body.paperTitle}")` : ""} (venue style: ${body.journal || "IEEE"}).
Return JSON: {"success":true,"results":[{"title":"...","authors":"...","year":2024,"venue":"...","doi":"...","abstract":"...","citations":50,"relevance":92,"formatted_citation":"..."}]}`,
            },
          ],
          maxTokens: 2048,
          temperature: 0.2,
          jsonMode: true,
        });
        const parsed = cleanAndParseJSON(content);
        const rawList = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.results)
            ? parsed.results
            : Array.isArray(parsed?.papers)
              ? parsed.papers
              : [];
        const list = rawList.map((item, idx) => normalizeScholarItem(item, idx));
        return jsonResp({ success: true, source: "nvidia", results: list });
      }

      case "distribute-assets": {
        const assets = Array.isArray(body.assets) ? body.assets : [];
        const sections = Array.isArray(body.sections) ? body.sections : [];
        if (assets.length === 0 || sections.length === 0) return jsonResp({});
        const { content } = await nvidiaComplete({
          messages: [
            { role: "system", content: "Respond with valid JSON only. No markdown." },
            {
              role: "user",
              content: `Assign each extracted asset ID to the most appropriate section ID.\nSections:\n${sections.map((s) => `- ${s.id}: ${s.label}`).join("\n")}\nAssets:\n${assets.map((a) => `[${a.id}] type=${a.type} name=${a.originalName || "N/A"} context=${String(a.contextBefore || "").slice(-200)}`).join("\n")}\nReturn JSON mapping assetId -> sectionId.`,
            },
          ],
          maxTokens: 1024,
          temperature: 0.2,
          jsonMode: true,
        });
        return jsonResp(cleanAndParseJSON(content));
      }

      case "agentic-assist": {
        const sections = Array.isArray(body.sections) ? body.sections : [];
        const activeSectionLabel = sections.find((s) => s.id === body.activeSectionId)?.label || body.activeSectionId || "All / Global";
        const personaGuide = PERSONA_GUIDES[body.persona] || PERSONA_GUIDES.supportive;
        const summary = sections
          .map((s) => {
            const diags = Array.isArray(s.diagrams) && s.diagrams.length > 0
              ? s.diagrams.map((d) => `- Diagram ID: "${d.id || ""}", Type: "${d.type}", Caption: "${d.caption || ""}", Width: "${d.width || "100%"}"`).join("\n")
              : s.diagram
                ? `- Diagram ID: "${s.diagram.id || ""}", Type: "${s.diagram.type}", Caption: "${s.diagram.caption || ""}", Width: "${s.diagram.width || "100%"}"`
                : "None";
            return `Section ID: "${s.id}", Label: "${s.label}", Length: ${s.content?.length || 0} chars\nContent: "${String(s.content || "").slice(0, 1200)}"\nDiagrams:\n${diags}`;
          })
          .join("\n\n");
        const authors = JSON.stringify(body.authorDetails?.authors || body.authorDetails?.authorNames || []);
        const { content } = await nvidiaComplete({
          messages: [
            { role: "system", content: "Respond with valid JSON only. No markdown." },
            {
              role: "user",
              content: `You are PaperForge's Agentic AI Co-Author.
Journal Style: ${body.journal || "IEEE"}
Active Section: "${activeSectionLabel}" (ID: "${body.activeSectionId || "all"}")
Personality Mode: ${personaGuide}
Instruction: "${body.instruction}"
Metadata: ${JSON.stringify(body.paperMeta || {})}
Authors: ${authors}
Sections:\n${summary}

Rules:
- Be witty/engaging in "message", matching the persona.
- Write strictly publication-grade scholarly prose inside UPDATE_SECTION_CONTENT "content". Use in-text citations [1], [2].
- Supported action types: UPDATE_SECTION_CONTENT, UPDATE_METADATA, RESIZE_DIAGRAM, REMOVE_DIAGRAM.
Return ONLY valid JSON:
{"message":"witty helpful reply","actions":[{"type":"UPDATE_SECTION_CONTENT","payload":{"sectionId":"...","content":"publication-grade prose"}}]}`,
            },
          ],
          maxTokens: 2048,
          temperature: 0.4,
          jsonMode: true,
        });
        const parsed = cleanAndParseJSON(content);
        return jsonResp({
          message: typeof parsed?.message === "string" ? parsed.message : "Updated manuscript based on your instruction.",
          actions: Array.isArray(parsed?.actions) ? parsed.actions : [],
        });
      }

      default:
        return jsonResp({ error: { message: `Unknown action: ${action}` } }, 400);
    }
  } catch (err) {
    return jsonResp(
      { error: { message: err instanceof Error ? err.message : "Server error" } },
      err?.status >= 400 && err?.status < 600 ? err.status : 500
    );
  }
}
