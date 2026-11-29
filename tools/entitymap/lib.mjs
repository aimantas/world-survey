// What the EntityMap generator, its verifier and the live check share: the constants of the standard
// (EntityMap v1.0, https://entitymap.org/spec/v1.0), how the visible text of a page is read, and the rules
// a map must keep. No file is written here.
//
//   validateMap({ root, shards }, { pageOf })   every structural rule, and every chunk against its source page.
//                                               `pageOf(sourceUrl)` returns the page's HTML (or null); the
//                                               verifier reads <dist>, check-live.mjs fetches the live site
import { SITE } from '../encyclopedia/lib.mjs';

export { SITE };
export const SPEC_VERSION = '1.0';
export const SPEC_SCHEMA = 'https://entitymap.org/spec/v1.0';
export const ENTITY_MAP_JSON = '/entitymap.json';
export const ENTITY_MAP_HTML = '/entitymap.html';
export const SHARD_DIR = '/entitymap';
export const ROOT_URL = SITE + ENTITY_MAP_JSON;
// The publisher is the brand, never the product or the domain (spec 3.1, 3.5). Every chunk repeats it exactly.
export const PUBLISHER = { name: 'Aimantas', url: 'https://aimantas.com/' };
// "generator-draft": made by this generator and not yet read line by line by a person. Set it to
// "self-declared" once the publisher has reviewed the published map (see README.md); nothing else changes.
export const VERIFICATION_STATUS = 'generator-draft';
export const PROFILE = 'core';
// The discovery tags the spec asks for (section 2). One spelling, used by every builder and every check.
export const HEAD_LINK = `<link rel="entitymap" type="application/json" href="${ROOT_URL}">`;
export const FOOTER_LABEL = 'EntityMap';
export const ROBOTS_LINE = `EntityMap: ${ROOT_URL}`;

export const VERIFICATION_VALUES = ['self-declared', 'generator-draft', 'third-party-verified'];
export const TYPES = ['Concept', 'ProprietaryTerm', 'Methodology', 'Metric', 'Taxonomy', 'Person', 'Organization', 'SoftwareProduct', 'PhysicalProduct', 'Service', 'Platform', 'Place', 'Event', 'Standard', 'Regulation'];
export const LEGACY_TYPES = ['DefinedTerm', 'Product', 'ScholarlyArticle', 'CreativeWork'];
export const TIER1 = ['INSTANCE_OF', 'PART_OF', 'INCLUDES', 'DEPENDS_ON', 'REQUIRES', 'MEASURES', 'PRODUCED_BY', 'REGULATED_BY', 'AUTHORED_BY', 'AFFILIATED_WITH', 'COVERS'];
export const TIER2 = ['RELATES_TO', 'PRECEDES', 'ENABLES', 'PREVENTS', 'CONFLICTS_WITH', 'DESCRIBED_BY', 'OFFERS'];
export const TIER3 = ['IMPROVES', 'DEGRADES', 'LEADS_TO', 'SUITED_FOR', 'TARGETS', 'ACHIEVES'];
export const PREDICATES = [...TIER1, ...TIER2, ...TIER3];
// This site's own policy on top of the standard: nothing here was confirmed by a person, so no interpretive
// predicate and no predicate of last resort is published.
export const NOT_PUBLISHED = [...TIER3, 'RELATES_TO'];
export const CONTENT_TYPES = ['definition', 'evidence', 'example', 'statistic', 'procedure'];
export const MAX_CHUNK = 600;
export const MAX_CHUNKS = 5;
const INVERSE_PAIRS = [['PART_OF', 'INCLUDES'], ['IMPROVES', 'DEGRADES'], ['ENABLES', 'PREVENTS'], ['OFFERS', 'PRODUCED_BY']];
const OFFER_TARGETS = ['SoftwareProduct', 'Service', 'Platform', 'PhysicalProduct'];
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
// A sameAs anchors an entity to the open knowledge graph: a Wikidata item or a Wikipedia article.
export const SAME_AS = /^https:\/\/(?:www\.wikidata\.org\/wiki\/Q[1-9]\d*|[a-z-]+\.wikipedia\.org\/wiki\/[^\s?#]+)$/;

// ---------- Text of a page ----------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', ndash: '–', mdash: '—', hellip: '…', times: '×', deg: '°', sup2: '²', shy: '­' };
export const decode = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENTITIES[e] ?? m;
});
// Whitespace only: every run of spaces, line breaks and no-break spaces becomes one space.
export const normalise = (s) => String(s).replace(/[\s    ]+/g, ' ').trim();
// Elements that sit inside a sentence: their tags vanish. Every other tag separates words.
const INLINE = 'a|abbr|b|bdi|cite|code|em|i|kbd|mark|q|s|small|span|strong|sub|sup|time|u|var|wbr';
const INLINE_TAG = new RegExp(`</?(?:${INLINE})\\b[^>]*>`, 'gi');
// The text of a piece of markup as a reader sees it: no tags, entities decoded, whitespace normalised.
export const textOf = (html) => normalise(decode(String(html).replace(INLINE_TAG, '').replace(/<[^>]+>/g, ' ')));
// The visible text of a whole page: what is left of <body> without scripts, styles and templates.
export function visibleText(html) {
  const body = String(html).match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? String(html);
  return textOf(body.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|template|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' '));
}
export const titleOf = (html) => { const t = String(html).match(/<title>([\s\S]*?)<\/title>/i)?.[1]; return t == null ? null : normalise(decode(t)); };
export const canonicalOf = (html) => String(html).match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? null;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Sentences of a paragraph, for cutting a passage to the chunk limit. A full stop, question or exclamation
// mark ends one when a space and a capital, a digit or an opening quote follow.
export const sentences = (text) => normalise(text).split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/u);
// As many leading sentences as fit a chunk (600 characters, five sentences), or null when the first is too long.
export function leadingPassage(text, max = MAX_CHUNK, most = 5) {
  const all = sentences(text);
  let out = '';
  for (const s of all.slice(0, most)) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  return out || null;
}

// ---------- The rules ----------
// Every entity of a map with the file it is in: [{ entity, file }], `file` being a root-relative path.
export function allEntities({ root, shards }) {
  return [
    ...(root.entities ?? []).map((entity) => ({ entity, file: ENTITY_MAP_JSON })),
    ...shards.flatMap((s) => (s.doc.entities ?? []).map((entity) => ({ entity, file: s.path }))),
  ];
}

// Returns { problems, stats }. `pageOf(url)` gives the HTML of a source page or null; it may be async.
export async function validateMap({ root, shards }, { pageOf, wikidata = null, checkPages = true } = {}) {
  const problems = [];
  const fail = (m) => problems.push(m);
  const need = (obj, fields, what) => { for (const f of fields) if (obj?.[f] == null || obj[f] === '' || (Array.isArray(obj[f]) && !obj[f].length)) fail(`${what}: no ${f}`); };

  // Root (spec 3.1) and the shard manifest (spec 2).
  const docs = [{ doc: root, what: ENTITY_MAP_JSON }, ...shards.map((s) => ({ doc: s.doc, what: s.path }))];
  for (const { doc, what } of docs) {
    need(doc, ['version', 'schema', 'publisher', 'generated', 'entities'], what);
    if (doc.version !== SPEC_VERSION) fail(`${what}: version is ${JSON.stringify(doc.version)}, must be "${SPEC_VERSION}"`);
    if (doc.schema !== SPEC_SCHEMA) fail(`${what}: schema is ${JSON.stringify(doc.schema)}, must be "${SPEC_SCHEMA}"`);
    need(doc.publisher, ['name', 'url'], `${what} publisher`);
    if (JSON.stringify(doc.publisher) !== JSON.stringify(root.publisher)) fail(`${what}: publisher differs from the manifest's`);
    if (!ISO_TIME.test(doc.generated ?? '')) fail(`${what}: generated is not an ISO 8601 timestamp (${doc.generated})`);
    if (doc.generated !== root.generated) fail(`${what}: generated differs from the manifest's`);
    if (doc.verificationStatus != null && !VERIFICATION_VALUES.includes(doc.verificationStatus)) fail(`${what}: verificationStatus ${JSON.stringify(doc.verificationStatus)} is not one of ${VERIFICATION_VALUES.join(', ')}`);
    if (doc.verificationStatus !== root.verificationStatus || doc.profile !== root.profile) fail(`${what}: verificationStatus or profile differs from the manifest's`);
    if (doc.verificationStatus === 'third-party-verified' && !doc.certification) fail(`${what}: third-party-verified without a certification`);
    if (doc.certification) fail(`${what}: carries a certification object, which this site has not been issued`);
  }
  if (/^(https?:|www\.)|\.[a-z]{2,}$/i.test(root.publisher?.name ?? '')) fail(`publisher.name "${root.publisher?.name}" looks like a domain`);
  if (root.shardOf != null) fail(`${ENTITY_MAP_JSON}: the manifest must not carry shardOf`);
  const listed = root.shards ?? [];
  if (listed.length !== shards.length) fail(`the manifest lists ${listed.length} shards, ${shards.length} were read`);
  for (const s of shards) {
    const entry = listed.find((x) => x.url === SITE + s.path);
    if (!entry) { fail(`${s.path}: not listed in the manifest's shards`); continue; }
    if (s.doc.shardOf !== ROOT_URL) fail(`${s.path}: shardOf is ${JSON.stringify(s.doc.shardOf)}, must be ${ROOT_URL}`);
    if (entry.entityCount !== (s.doc.entities ?? []).length) fail(`${s.path}: the manifest says ${entry.entityCount} entities, the file has ${(s.doc.entities ?? []).length}`);
    if (!ISO_TIME.test(entry.lastModified ?? '')) fail(`${s.path}: lastModified in the manifest is not an ISO 8601 timestamp`);
  }

  // Entities (3.2), relations (3.3), chunks (3.4).
  const all = allEntities({ root, shards });
  const byId = new Map(), chunkIds = new Set();
  for (const { entity: e, file } of all) {
    if (e.entityId && byId.has(e.entityId)) fail(`${e.entityId}: entityId is used twice (${byId.get(e.entityId).file} and ${file})`);
    else if (e.entityId) byId.set(e.entityId, { entity: e, file });
  }
  const publisher = root.publisher?.name;
  const pages = new Map(); // sourceUrl -> { title, text } | null
  const stats = { entities: all.length, chunks: 0, relations: 0, byType: {}, byPredicate: {}, pages: 0, sameAs: 0 };
  const declared = new Set(); // "a|PREDICATE|b"
  for (const { entity: e, file } of all) {
    const what = `${e.entityId ?? '(no entityId)'} in ${file}`;
    need(e, ['entityId', '@type', 'name', 'description', 'hasChunks'], what);
    if (e.entityId && !/^[a-z][a-z0-9_]*$/.test(e.entityId)) fail(`${what}: entityId is not lower-case letters, digits and underscores`);
    if (LEGACY_TYPES.includes(e['@type'])) fail(`${what}: "${e['@type']}" is a v0.x type`);
    else if (!TYPES.includes(e['@type'])) fail(`${what}: @type "${e['@type']}" is not a v1.0 core type`);
    stats.byType[e['@type']] = (stats.byType[e['@type']] ?? 0) + 1;
    const n = sentences(e.description ?? '').length;
    if (e.description && (n < 1 || n > 3)) fail(`${what}: the description has ${n} sentences, must be 1 to 3`);
    if (e.status && e.status !== 'active' && !e.replacedBy) fail(`${what}: status ${e.status} without replacedBy`);
    if (e.sameAs != null) {
      stats.sameAs++;
      if (typeof e.sameAs !== 'string' || !SAME_AS.test(e.sameAs)) fail(`${what}: sameAs ${JSON.stringify(e.sameAs)} is not a Wikidata or Wikipedia URI`);
      else if (wikidata && !wikidata.has(e.sameAs)) fail(`${what}: sameAs ${e.sameAs} is not one of the items confirmed in tools/entitymap/wikidata.json`);
    } else if (e['@type'] === 'Concept') fail(`${what}: a Concept without sameAs`);
    const chunks = e.hasChunks ?? [];
    if (chunks.length > MAX_CHUNKS) fail(`${what}: ${chunks.length} chunks, at most ${MAX_CHUNKS}`);
    for (const c of chunks) {
      stats.chunks++;
      const cw = `${c.chunkId ?? '(no chunkId)'} of ${e.entityId}`;
      need(c, ['chunkId', 'text', 'sourceUrl', 'pageTitle', 'publisher'], cw);
      if (c.chunkId && chunkIds.has(c.chunkId)) fail(`${cw}: chunkId is used twice`);
      chunkIds.add(c.chunkId);
      if (c.publisher !== publisher) fail(`${cw}: publisher ${JSON.stringify(c.publisher)} is not exactly publisher.name ${JSON.stringify(publisher)}`);
      if ((c.text ?? '').length > MAX_CHUNK) fail(`${cw}: the text is ${c.text.length} characters, over ${MAX_CHUNK}`);
      if (c.text && c.text !== normalise(c.text)) fail(`${cw}: the text carries line breaks or doubled spaces`);
      const ns = sentences(c.text ?? '').length;
      if (c.text && ns > 5) fail(`${cw}: ${ns} sentences, at most 5`);
      if (c.retrieved != null && !ISO_TIME.test(c.retrieved)) fail(`${cw}: retrieved is not an ISO 8601 timestamp`);
      if (c.contentType != null && !CONTENT_TYPES.includes(c.contentType)) fail(`${cw}: contentType "${c.contentType}"`);
      if (c.relevanceScore != null && !(c.relevanceScore >= 0 && c.relevanceScore <= 1)) fail(`${cw}: relevanceScore outside 0 to 1`);
      if (!String(c.sourceUrl ?? '').startsWith(`${SITE}/`)) { fail(`${cw}: sourceUrl ${c.sourceUrl} is not a page of ${SITE}`); continue; }
      if (!checkPages || !pageOf) continue;
      // The passage is on its page word for word, and the page's title is the one the chunk names.
      if (!pages.has(c.sourceUrl)) {
        const html = await pageOf(c.sourceUrl);
        pages.set(c.sourceUrl, html == null ? null : { title: titleOf(html), text: visibleText(html), canonical: canonicalOf(html) });
      }
      const page = pages.get(c.sourceUrl);
      if (!page) { fail(`${cw}: the source page ${c.sourceUrl} cannot be read`); continue; }
      if (page.canonical && page.canonical !== c.sourceUrl) fail(`${cw}: sourceUrl ${c.sourceUrl} is not the page's canonical address (${page.canonical})`);
      if (page.title !== c.pageTitle) fail(`${cw}: pageTitle ${JSON.stringify(c.pageTitle)} is not the page's title ${JSON.stringify(page.title)}`);
      if (!page.text.includes(normalise(c.text ?? '\u0000'))) fail(`${cw}: the text is not on ${c.sourceUrl} word for word: ${JSON.stringify(String(c.text).slice(0, 90))}`);
    }
    for (const r of e.relations ?? []) {
      stats.relations++;
      const rw = `${e.entityId} ${r.predicate} ${r.targetName ?? r.targetId}`;
      need(r, ['predicate', 'targetName'], rw);
      if (!PREDICATES.includes(r.predicate)) { fail(`${rw}: "${r.predicate}" is not a v1.0 predicate`); continue; }
      stats.byPredicate[r.predicate] = (stats.byPredicate[r.predicate] ?? 0) + 1;
      if (TIER3.includes(r.predicate) && !r.confidence) fail(`${rw}: a Tier 3 predicate without confidence`);
      if (NOT_PUBLISHED.includes(r.predicate)) fail(`${rw}: ${r.predicate} is not published by this site (no interpretive predicates, no RELATES_TO, until a person has reviewed the map)`);
      if (r.predicate === 'MEASURES' && e['@type'] !== 'Metric') fail(`${rw}: MEASURES from a ${e['@type']}`);
      if (r.predicate === 'AFFILIATED_WITH' && e['@type'] !== 'Person') fail(`${rw}: AFFILIATED_WITH from a ${e['@type']}`);
      if (r.predicate === 'COVERS' && !['Concept', 'ProprietaryTerm', 'Taxonomy'].includes(e['@type'])) fail(`${rw}: COVERS from a ${e['@type']}`);
      if (r.predicate === 'OFFERS' && e['@type'] !== 'Organization') fail(`${rw}: OFFERS from a ${e['@type']}`);
      if (r.targetId == null) { if (!r.targetUri && !r.targetDescription) fail(`${rw}: no targetId, targetUri or targetDescription`); continue; }
      const target = byId.get(r.targetId);
      if (!target) { fail(`${rw}: targetId ${r.targetId} is not an entity of this map`); continue; }
      if (r.targetId === e.entityId) fail(`${rw}: an entity related to itself`);
      if (r.targetName !== target.entity.name) fail(`${rw}: targetName differs from the target's name "${target.entity.name}"`);
      if (r.predicate === 'OFFERS' && !OFFER_TARGETS.includes(target.entity['@type'])) fail(`${rw}: OFFERS a ${target.entity['@type']}`);
      // A target in another file is named with that file; one in the same file is not.
      const wantShard = target.file === file ? undefined : target.file;
      if (r.targetShard !== wantShard) fail(`${rw}: targetShard is ${JSON.stringify(r.targetShard)}, the target is in ${target.file}${wantShard ? '' : ' (the same file: leave it out)'}`);
      if (declared.has(`${e.entityId}|${r.predicate}|${r.targetId}`)) fail(`${rw}: declared twice`);
      declared.add(`${e.entityId}|${r.predicate}|${r.targetId}`);
    }
  }
  // Inverse pairs are implicit: never both directions between the same two entities (spec 5, section 7).
  for (const key of declared) {
    const [a, p, b] = key.split('|');
    for (const [x, y] of INVERSE_PAIRS) {
      const other = p === x ? y : p === y ? x : null;
      if (!other) continue;
      // PART_OF/INCLUDES and OFFERS/PRODUCED_BY are the same statement told from the other side; the other
      // two pairs contradict each other between the same subject and object.
      const clash = ['PART_OF', 'INCLUDES', 'OFFERS', 'PRODUCED_BY'].includes(p) ? `${b}|${other}|${a}` : `${a}|${other}|${b}`;
      if (declared.has(clash) && key < clash) fail(`${a} and ${b}: both ${p} and ${other} are declared between them`);
    }
  }
  stats.pages = [...pages.values()].filter(Boolean).length;
  return { problems, stats };
}
