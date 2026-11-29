// The field course: all 195 countries in short lessons of neighbours, region by region.
// Pure data in, pure data out: the game reads it at runtime and tools/seo reads it at build time,
// so a lesson has the same countries and the same URL in both.
//
// Group and lesson names come from a catalog (course.group.<id>, course.lesson in src/i18n/en.js).
// buildCourse(countries) is English; buildCourse(countries, catalog) names the same lessons in that
// catalog's language. Slugs and paths are made from the group id, so they are the same in every language.
import { translator } from '../i18n/translate.js';

export const COURSE_REGIONS = ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania'];

// Teaching order inside each region. A group is one or more subregions taught together;
// subregions with two or three countries ride along with a neighbour. The id is the slug of the
// group's English name.
const GROUPS = {
  Europe: [
    { id: 'western-europe', subs: ['Western Europe'] },
    { id: 'northern-europe', subs: ['Northern Europe'] },
    { id: 'southern-europe', subs: ['Southern Europe'] },
    { id: 'central-europe', subs: ['Central Europe'] },
    { id: 'southeast-europe', subs: ['Southeast Europe'] },
    { id: 'eastern-europe', subs: ['Eastern Europe'] },
  ],
  Asia: [
    { id: 'eastern-asia', subs: ['Eastern Asia'] },
    { id: 'south-eastern-asia', subs: ['South-Eastern Asia'] },
    { id: 'southern-asia', subs: ['Southern Asia'] },
    { id: 'central-asia', subs: ['Central Asia'] },
    { id: 'western-asia', subs: ['Western Asia'] },
  ],
  Africa: [
    { id: 'northern-africa', subs: ['Northern Africa'] },
    { id: 'western-africa', subs: ['Western Africa'] },
    { id: 'middle-africa', subs: ['Middle Africa'] },
    { id: 'eastern-africa', subs: ['Eastern Africa'] },
    { id: 'southern-africa', subs: ['Southern Africa'] },
  ],
  Americas: [
    { id: 'north-and-central-america', subs: ['North America', 'Central America'] },
    { id: 'caribbean', subs: ['Caribbean'] },
    { id: 'south-america', subs: ['South America'] },
  ],
  Oceania: [
    { id: 'australia-and-melanesia', subs: ['Australia and New Zealand', 'Melanesia'] },
    { id: 'polynesia-and-micronesia', subs: ['Polynesia', 'Micronesia'] },
  ],
};
// Countries no group names (a new subregion in the data) are still taught, under this one.
const REST = 'more-countries';

const LESSON_MAX = 6;
const RAD = Math.PI / 180;

function km(a, b) {
  const dLat = (b[0] - a[0]) * RAD;
  const dLng = (b[1] - a[1]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Walk the group from its north-west corner, always stepping to the nearest country not yet visited,
// so each lesson is a cluster of neighbours rather than an alphabetical slice.
function chain(list) {
  const left = list.slice().sort((a, b) => a.name.localeCompare(b.name));
  const lng0 = Math.min(...left.map((c) => c.labelLatLng[1]));
  const lat0 = Math.max(...left.map((c) => c.labelLatLng[0]));
  let at = [lat0, lng0];
  const out = [];
  while (left.length) {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < left.length; i++) {
      const d = km(at, left[i].labelLatLng);
      if (d < bd) { bd = d; best = i; }
    }
    const [c] = left.splice(best, 1);
    out.push(c);
    at = c.labelLatLng;
  }
  return out;
}

// Even chunks of at most LESSON_MAX: 17 countries become 6, 6 and 5.
function chunks(list) {
  const n = Math.ceil(list.length / LESSON_MAX);
  const out = [];
  let i = 0;
  for (let k = 0; k < n; k++) {
    const size = Math.ceil((list.length - i) / (n - k));
    out.push(list.slice(i, i + size));
    i += size;
  }
  return out;
}

export function buildCourse(countries, catalog) {
  const t = translator(catalog);
  const sovereign = countries.filter((c) => c.sovereign && c.labelLatLng);
  const lessons = [];
  // One lesson: its slug is the group id plus the part number when the group has several parts
  // ("western-europe-2"), exactly the slug of its English name.
  const lesson = (id, part, numbered, region, list) => {
    const group = t(`course.group.${id}`);
    const slug = numbered ? `${id}-${part}` : id;
    return {
      id: slug,
      slug,
      path: `/learn/${slug}/`,
      region,
      group,
      name: numbered ? t('course.lesson', { group, part }) : group,
      part,
      iso3: list.map((c) => c.iso3),
    };
  };
  for (const region of COURSE_REGIONS) {
    for (const group of GROUPS[region]) {
      const members = sovereign.filter((c) => c.region === region && group.subs.includes(c.subregion));
      if (!members.length) continue;
      const parts = chunks(chain(members));
      parts.forEach((part, k) => {
        const { iso3, ...l } = lesson(group.id, k + 1, parts.length > 1, region, part);
        lessons.push({ ...l, parts: parts.length, iso3 });
      });
    }
  }
  lessons.forEach((l, i) => { l.number = i + 1; });
  // Anything the groups missed (a new subregion in the data) still gets taught.
  const taught = new Set(lessons.flatMap((l) => l.iso3));
  const missed = sovereign.filter((c) => !taught.has(c.iso3));
  if (missed.length) {
    chunks(chain(missed)).forEach((part, k) => {
      const { iso3, ...l } = lesson(REST, k + 1, true, part[0].region, part);
      lessons.push({ ...l, parts: 1, iso3, number: lessons.length + 1 });
    });
  }
  return {
    lessons,
    total: lessons.length,
    bySlug: new Map(lessons.map((l) => [l.slug, l])),
    byRegion: (region) => lessons.filter((l) => l.region === region),
  };
}
