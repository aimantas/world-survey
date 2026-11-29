// The lists made from the facts registry: one ranking page per ranked fact (data/facts.json, plus the five
// ranked figures data/encyclopedia.json already held) and the list of countries that drive on the left.
// lists.mjs calls this with its own furniture (`kit`), so these pages are built exactly like the twelve
// written by hand there. Every sentence comes from the page catalog (ranking*, left*, and one set of fact*
// entries per fact in tools/i18n/<code>.mjs).
import { MIN_RANK_YEAR, esc } from '../encyclopedia/lib.mjs';
import { FIELDS, EXISTING_STAT_LISTS } from '../facts/registry.mjs';
import { LISTS, listPath } from './urls.mjs';
import { srcLink, licLink } from './chrome.mjs';
import { median, yearsOf } from './data.mjs';
import { tiers, fit } from '../i18n/data.mjs';

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';

// A fact's deck ("Live births in a year per 1,000 people, highest first") in its two parts: what is measured
// and the order of the list. The cut is at the last comma of the deck, wherever the language puts its other
// commas; a deck without a comma has no order of its own. The catalog's sentences get both parts by name
// (rankingSectionSub, rankingDatasetDesc), so no catalog has to cut a deck itself.
export function deckParts(deck) {
  const at = String(deck).lastIndexOf(', ');
  return at < 0 ? { lead: String(deck), order: '' } : { lead: deck.slice(0, at), order: deck.slice(at + 2) };
}

export function buildFactLists(kit) {
  const { D, add, table, COL, cell, rankedTable, section, refs, ranked, staleOf, missingOf, num, yr, checkDesc, label } = kit;
  const { recs, SRC, factsDoc, encDoc, T, F, L } = D;
  // The text of one fact: its catalog entries by name (t.row, t.fig(v) ...).
  const textOf = (id) => ({
    row: T[`factRow_${id}`], list: T[`factListName_${id}`], by: T[`factBy_${id}`], most: T[`factMost_${id}`], deck: T[`factDeck_${id}`],
    th: T[`factTh_${id}`], what: T[`factWhat_${id}`], fig: T[`factFig_${id}`], cell: T[`factCell_${id}`],
  });
  const wikidataLink = `<a href="${SRC.wd.url}">${esc(SRC.wd.name)}</a>`;
  const wikidataLic = `<span>(<a href="${CC0}">${esc(SRC.wd.licence)}</a>)</span>`;
  // Two more lists of the same group, for the buttons under the summary.
  const siblings = (list) => {
    const group = LISTS.filter((l) => l.group === list.group && l.slug !== list.slug);
    const at = LISTS.filter((l) => l.group === list.group).findIndex((l) => l.slug === list.slug);
    return [...group.slice(at), ...group.slice(0, at)].slice(0, 2).map((l) => [listPath(l.slug), label(l), 'flag']);
  };

  // Where a ranked fact comes from: source record, indicator code and name, retrieval date.
  function origin(list) {
    if (list.from === 'encyclopedia') {
      const code = EXISTING_STAT_LISTS.find((f) => f.id === list.fact).indicator;
      const what = encDoc.sources.find((s) => s.what.startsWith(`${list.fact}:`))?.what ?? '';
      const name = what.slice(list.fact.length + 2).split(` (${code})`)[0] || T[`factRow_${list.fact}`];
      return { kind: 'wb', src: SRC.wb, short: T.srcShort_encyclopedia, code, name, page: `https://data.worldbank.org/indicator/${code}`, retrieved: D.retrieved, modified: D.generated };
    }
    const f = factsDoc.fields[list.fact];
    if (f.source === 'wikidata') return { kind: 'wikidata', src: SRC.wd, short: T.srcShort_wikidata, retrieved: D.factsRetrieved, modified: D.factsGenerated };
    return { kind: 'wb', src: f.source === 'wgi' ? SRC.wgi : SRC.wb, short: T[`srcShort_${f.source}`], code: f.indicator, name: f.indicatorName, page: f.page, retrieved: D.factsRetrieved, modified: D.factsGenerated };
  }

  function ranking(list) {
    const key = list.fact, t = textOf(key), o = origin(list), peak = key === 'highestPoint';
    const rl = ranked(key), N = rl.length;
    if (N < 3) throw new Error(`/lists/${list.slug}/: only ${N} countries have a figure`);
    const v = (r) => r.m[key].value, y = (r) => r.m[key].year;
    const tops = rl.filter((r) => r.rank[key] === 1), top = tops[0];
    const bottomV = v(rl.at(-1)), bottoms = rl.filter((r) => v(r) === bottomV), bottom = bottoms[0];
    const second = rl[tops.length];
    const med = median(rl.map(v));
    const above = rl.filter((r) => v(r) > med).length, below = rl.filter((r) => v(r) < med).length;
    const split = above + below >= N - 1 && Math.abs(above - below) <= 1;
    const yrs = yearsOf(rl.map((r) => r.m[key])); // "2024" or "2021–2025", null for undated facts
    const [lo, hi] = yrs ? [Math.min(...rl.map(y)), Math.max(...rl.map(y))] : [null, null];
    const sameYear = (list2) => (list2.every((r) => y(r) === y(list2[0])) ? y(list2[0]) : null);
    // A highest point is named as the page's language names it: the catalog gets the English label and
    // L.peakIn puts the language's name wherever a sentence left it in English (see tools/i18n/load.mjs).
    const peakOf = (r) => r.m[key].name;
    const figOf = (r) => (peak ? L.peakIn(T.factsPeak({ name: esc(peakOf(r)), fig: t.fig(v(r)) }), peakOf(r)) : t.fig(v(r)));
    const parts = deckParts(t.deck);
    const stale = staleOf(key), no = missingOf(key);

    const p1 = [peak
      ? L.peakIn(T.rankingPeakLead({ tops: refs(tops), n: N, peak: esc(peakOf(top)), fig: t.fig(v(top)) }), peakOf(top))
      : T.rankingLead({ most: t.most, tops: refs(tops), n: N, fig: t.fig(v(top)), when: sameYear(tops), source: o.short })];
    if (tops.length === 1 && second) p1.push(T.rankingFollows({ second: second.ref, fig: figOf(second), when: y(second) }));
    const p2 = [peak && bottoms.length === 1
      ? L.peakIn(T.rankingPeakBottom({ bottom: bottom.ref, peak: esc(peakOf(bottom)), fig: t.fig(bottomV) }), peakOf(bottom))
      : T.rankingBottom({ bottoms: refs(bottoms), fig: t.fig(bottomV), when: sameYear(bottoms) }), T.rankingMedian({ fig: t.fig(med), split })];
    if (peak) p2.push(T.rankingPeakCounts({ over4000: rl.filter((r) => v(r) > 4000).length, under500: rl.filter((r) => v(r) < 500).length }));
    const p3 = [t.what, o.kind === 'wikidata' ? T.rankingUndated({ date: o.retrieved }) : T.rankingYears({ lo, hi, source: o.short })];
    if (list.group === 'governance') p3.push(T.rankingGovernanceNote);
    if (list.from === 'encyclopedia') p3.push(T.rankingRoundedRanks);
    const p4 = [];
    if (stale.length) p4.push(T.rankingStale({ items: stale.map((r) => ({ c: r.ref, year: y(r) })), minYear: MIN_RANK_YEAR }));
    if (no.length) p4.push(peak ? T.rankingMissingPeak({ k: no.length }) : T.rankingMissing({ countries: refs(no), source: o.short }));
    const paras = [p1, p2, p3, p4].filter((p) => p.length).map((p) => p.filter(Boolean).join(' '));

    const plainFig = (r) => figOf(r).replace(/&amp;/g, '&');
    const desc = checkDesc(list.slug, ...tiers(T.rankingDesc, {
      by: t.by, n: N, source: o.short, years: yrs, top: top.ref, k: tops.length, topFig: plainFig(top),
      bottom: bottom.ref, bottomFig: t.fig(bottomV), medFig: t.fig(med),
    }));
    const endCell = (group, v0) => (group.length === 1 ? `${esc(group[0].name)} <small>${t.fig(v0)}</small>` : `${T.rankingTied({ k: group.length })} <small>${t.fig(v0)}</small>`);
    const caption = `${T.rankingTableCaption({ row: t.row, source: o.kind === 'wikidata' ? T.rankingPeakSource({ name: o.src.name }) : `${o.short}`, licence: o.src.licence, dated: o.kind !== 'wikidata' })}${list.from === 'encyclopedia' ? ` ${T.rankingRoundedRanks}` : ''}${stale.length ? ` ${T.rankingStaleCaption({ minYear: MIN_RANK_YEAR })}` : ''}`;
    const computed = `${T.retrieved({ date: o.retrieved })} ${T.rankingComputed}`;
    const sources = o.kind === 'wikidata'
      ? [T.sourceLine({ what: T.rankingPeakWhat, link: wikidataLink, licence: wikidataLic }), computed]
      : [T.rankingSourceWb({ link: `<a href="${o.page}">${esc(L.sourceName(o.name))}</a>`, sourceLink: srcLink(o.src), licence: licLink(o.src) }), computed];
    // The Dataset markup names the series in the page's language. A language whose catalog has no sourceName
    // yet gets the fact's own name (factRow_<id>) there and the source as its other entries name it, so
    // nothing in the markup is English; the visible link above keeps the publisher's title until then.
    const series = o.name ? L.sourceName(o.name, t.row) : t.row;
    const seriesTitle = L.has('sourceName')
      ? `${o.src.name}${F.colon}${series} (${o.code})`
      : o.src === SRC.wgi ? `${o.short}${F.colon}${series} (${o.code})` : T.datasetWdi({ label: series, code: o.code });
    const dsSource = o.kind === 'wikidata'
      ? { publisher: T.datasetWikidataPublisher, title: T.datasetPeakTitle, url: o.src.url, licence: o.src.licence, licenceUrl: CC0 }
      : { publisher: T.srcWb, title: seriesTitle, url: o.page, licence: o.src.licence, licenceUrl: o.src.licenceUrl };

    add(list.slug, {
      title: fit(60, tiers(T.rankingTitle, { list: t.list })), desc, modified: o.modified,
      headL: T.listHeadRanked({ n: N }), headR: esc(yrs ? `${o.short} · ${yrs}` : o.short), deck: esc(t.deck),
      cells: [[T.cellHighest, endCell(tops, v(top))], [T.cellLowest, endCell(bottoms, bottomV)], [T.cellMedian, t.fig(med)], [T.cellWithData, T.ofTotalHtml({ n: N, total: recs.length })]],
      paras,
      cta: [['/higher-or-lower/', T.ctaHigherLower], ...siblings(list)],
      main: section(T.allCountries({ n: recs.length }), esc(T.rankingSectionSub({ deck: t.deck, ...parts })), rankedTable({
        key, list: rl, th: esc(t.th), sub: esc(o.short), fmt: (r) => num(t.cell(v(r))), caption,
        ...(peak ? { extra: (r) => (r.m[key]?.name ? `<span class="src">${esc(L.heading(L.peakName(r.m[key].name)))}</span>` : '') } : {}),
      })),
      sources,
      items: rl,
      dataset: { description: T.rankingDatasetDesc({ list: t.list, deck: t.deck, ...parts, n: N, source: o.short, years: yrs }), variable: o.kind === 'wikidata' ? t.row : series, ...(yrs ? { coverage: yrs.replace('–', '/') } : {}), sources: [dsSource] },
      indexFig: T.listFigRanked({ n: N }),
      indexBlurb: T.rankingBlurb({ top: top.ref, k: tops.length, topFig: plainFig(top), bottom: bottom.ref, bottomFig: t.fig(bottomV) }),
    });
  }

  // Countries that drive on the left: a membership list like the landlocked and island lists.
  function leftSide(list) {
    const total = recs.length;
    const members = recs.filter((r) => r.f.drivingSide?.value === 'left'), N = members.length;
    const withPop = members.filter((r) => r.m.population && !r.m.population.stale).sort((a, b) => b.m.population.value - a.m.population.value);
    const byArea = [...members].sort((a, b) => b.m.area.value - a.m.area.value);
    const top = withPop[0], largest = byArea[0];
    const islands = members.filter((r) => r.c.island).length;
    const byRegion = D.byRegion(members);
    const paras = [
      T.leftLead({ n: N, total, byRegion }),
      `${T.leftSecond({ top: top.ref, population: top.m.population.value, year: top.m.population.year, largest: largest.ref, area: largest.m.area.value })} ${T.leftThird({ islands, n: N })}`,
      T.leftSource({ date: D.factsRetrieved }),
    ];
    const rows = members.map((r) => ({
      region: r.region,
      cells: [cell.flag(r), cell.country(r, r.c.capital ? `<span class="src">${esc(r.c.capital)}</span>` : ''),
        r.m.population ? { html: `${num(F.int(r.m.population.value))}${yr(r.m.population.year)}`, sort: r.m.population.value } : cell.none(),
        { html: num(D.areaNum(r.m.area.value)), sort: r.m.area.value }, cell.region(r)],
    }));
    const island = LISTS.find((l) => l.slug === 'island-countries');
    add(list.slug, {
      title: T.leftTitle({ n: N }), modified: D.factsGenerated,
      desc: checkDesc(list.slug, ...tiers(T.leftDesc, { n: N, total, byRegion, top: top.ref })),
      headL: T.listHeadOf({ n: N, total }), headR: esc(SRC.wd.short), deck: esc(T.leftDeck),
      cells: [[T.leftCellLeft, T.ofTotalHtml({ n: N, total })], [T.leftCellRight, `${total - N}`], [T.cellMostPeople, esc(top.name)], [T.cellRegions, `${byRegion.length}`]],
      paras,
      cta: [['/play/find/', T.ctaFindOnGlobe, 'globe'], ...siblings(list), [listPath(island.slug), label(island), 'flag']].slice(0, 3),
      main: section(T.leftSection({ n: N }), T.sortAZ, table({
        multi: true,
        cols: [COL.flag, { ...COL.country, head: `${COL.country.head}<span class="src">${T.colCapital}</span>` }, { head: T.labelPopulation, sub: esc(SRC.wb.short), cls: 'r', sort: 'number' }, { head: T.colAreaKm2, sub: esc(SRC.wc.short), cls: 'r hide-s', sort: 'number' }, COL.region],
        rows,
        caption: T.leftCaption({ wc: `${esc(SRC.wc.name)}, ${SRC.wc.licence}`, wb: SRC.wb.licence }),
      })),
      sources: [T.sourceLine({ what: T.leftWhat, link: wikidataLink, licence: wikidataLic }), T.sourceLine({ what: T.leftWcWhat, link: srcLink(SRC.wc), licence: licLink(SRC.wc) }), `${T.retrieved({ date: D.factsRetrieved })} ${T.leftComputed}`],
      items: members, order: 'https://schema.org/ItemListUnordered',
      indexFig: T.listFigListed({ n: N }), indexBlurb: T.leftBlurb({ byRegion, total, n: N }),
    });
  }

  const known = new Set([...FIELDS.map((f) => f.id), ...EXISTING_STAT_LISTS.map((f) => f.id)]);
  for (const list of LISTS.filter((l) => l.fact)) {
    if (!known.has(list.fact) || !T[`factRow_${list.fact}`]) throw new Error(`/lists/${list.slug}/: no registry or text entry for ${list.fact}`);
    if (list.fact === 'drivingSide') leftSide(list);
    else ranking(list);
  }
}
