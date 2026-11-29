// Turning a catalog entry into text. No DOM and no active language in here: the game (src/i18n/index.js)
// and the page builders (Node) both pass the catalog they want.
import en from './en.js';

const PLACEHOLDER = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

// The {name} placeholders of a string entry, sorted and unique.
export const placeholders = (template) => [...new Set([...String(template).matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();

// 'Best {score}' + { score: '1,200' } -> 'Best 1,200'. A placeholder with no value is left as written,
// so a slip shows on screen instead of printing "undefined".
export function fill(template, vars) {
  const text = String(template);
  if (!vars) return text;
  return text.replace(PLACEHOLDER, (whole, name) => (vars[name] == null ? whole : String(vars[name])));
}

// An entry is a string with placeholders or a function of the same variables.
export const render = (entry, vars) => (typeof entry === 'function' ? String(entry(vars || {})) : fill(entry, vars));

const own = (catalog, key) => (catalog && Object.prototype.hasOwnProperty.call(catalog, key) ? catalog[key] : undefined);

// translator(catalog)(key, vars): the catalog's entry, or the English one when the key is missing there
// or the entry throws. An unknown key prints itself.
export function translator(catalog = en) {
  return (key, vars) => {
    const entry = catalog === en ? undefined : own(catalog, key);
    if (entry != null) {
      try {
        return render(entry, vars);
      } catch {
        /* a broken entry never breaks a screen: English below */
      }
    }
    const base = own(en, key);
    return base == null ? key : render(base, vars);
  };
}

export { en };
