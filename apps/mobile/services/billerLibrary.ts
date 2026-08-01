import { ENV } from '../constants/env';

/**
 * Biller logo library.
 *
 * Logos are fetched through Brandfetch's image CDN.
 * URL format: https://cdn.brandfetch.io/{domain}?c={clientId}
 *
 * Each entry has:
 *  - name: canonical display name
 *  - keywords: lower-case terms the user might type
 *  - logoUrl: Brandfetch logo URL
 *  - categoryHint: suggested parent category name to pre-select
 */

export type BillerEntry = {
  name: string;
  keywords: string[];
  logoUrl: string;
  categoryHint: string;
};

const logo = (domain: string) => {
  const clientId = ENV.BRANDFETCH_CLIENT_ID.trim();
  const encodedDomain = encodeURIComponent(domain);

  if (!clientId) return `https://cdn.brandfetch.io/${encodedDomain}`;
  return `https://cdn.brandfetch.io/${encodedDomain}?c=${encodeURIComponent(clientId)}`;
};

export const BILLER_LIBRARY: BillerEntry[] = [
  // ── Streaming ──────────────────────────────────────────────
  { name: 'Netflix',         keywords: ['netflix', 'nflix'],                             logoUrl: logo('netflix.com'),       categoryHint: 'Streaming' },
  { name: 'Hulu',            keywords: ['hulu'],                                          logoUrl: logo('hulu.com'),           categoryHint: 'Streaming' },
  { name: 'Disney+',         keywords: ['disney', 'disney+', 'disneyplus'],              logoUrl: logo('disneyplus.com'),     categoryHint: 'Streaming' },
  { name: 'HBO Max',         keywords: ['hbo', 'max', 'hbomax', 'hbo max'],              logoUrl: logo('max.com'),            categoryHint: 'Streaming' },
  { name: 'Amazon Prime',    keywords: ['amazon', 'prime', 'amazon prime', 'prime video'],logoUrl: logo('amazon.com'),         categoryHint: 'Streaming' },
  { name: 'Apple TV+',       keywords: ['apple tv', 'appletv', 'apple tv+'],             logoUrl: logo('apple.com'),          categoryHint: 'Streaming' },
  { name: 'Peacock',         keywords: ['peacock', 'nbc peacock'],                        logoUrl: logo('peacocktv.com'),      categoryHint: 'Streaming' },
  { name: 'Paramount+',      keywords: ['paramount', 'paramount+', 'cbs'],               logoUrl: logo('paramountplus.com'),  categoryHint: 'Streaming' },
  { name: 'YouTube Premium', keywords: ['youtube', 'youtube premium', 'yt premium'],     logoUrl: logo('youtube.com'),        categoryHint: 'Streaming' },
  { name: 'Spotify',         keywords: ['spotify'],                                       logoUrl: logo('spotify.com'),        categoryHint: 'Streaming' },
  { name: 'Apple Music',     keywords: ['apple music', 'itunes'],                         logoUrl: logo('apple.com'),          categoryHint: 'Streaming' },
  { name: 'Tidal',           keywords: ['tidal'],                                          logoUrl: logo('tidal.com'),          categoryHint: 'Streaming' },

  // ── Internet & Phone ───────────────────────────────────────
  { name: 'Xfinity',         keywords: ['xfinity', 'comcast'],                            logoUrl: logo('xfinity.com'),        categoryHint: 'Internet & Phone' },
  { name: 'AT&T',            keywords: ['att', 'at&t', 'at and t'],                       logoUrl: logo('att.com'),            categoryHint: 'Internet & Phone' },
  { name: 'Verizon',         keywords: ['verizon', 'vzw'],                                 logoUrl: logo('verizon.com'),        categoryHint: 'Internet & Phone' },
  { name: 'T-Mobile',        keywords: ['tmobile', 't-mobile', 't mobile'],               logoUrl: logo('t-mobile.com'),       categoryHint: 'Internet & Phone' },
  { name: 'Spectrum',        keywords: ['spectrum', 'charter'],                            logoUrl: logo('spectrum.com'),       categoryHint: 'Internet & Phone' },
  { name: 'Cox',             keywords: ['cox', 'cox cable', 'cox internet'],               logoUrl: logo('cox.com'),            categoryHint: 'Internet & Phone' },
  { name: 'CenturyLink',     keywords: ['centurylink', 'lumen', 'century link'],          logoUrl: logo('centurylink.com'),    categoryHint: 'Internet & Phone' },
  { name: 'Frontier',        keywords: ['frontier', 'frontier internet'],                  logoUrl: logo('frontier.com'),       categoryHint: 'Internet & Phone' },
  { name: 'Google Fi',       keywords: ['google fi', 'fi', 'project fi'],                  logoUrl: logo('fi.google.com'),      categoryHint: 'Internet & Phone' },

  // ── Utilities ──────────────────────────────────────────────
  { name: 'AES',             keywords: ['aes', 'aes electric', 'aes indiana', 'aes ohio'], logoUrl: logo('aes.com'),           categoryHint: 'Utilities' },
  { name: 'Duke Energy',     keywords: ['duke', 'duke energy'],                             logoUrl: logo('duke-energy.com'),   categoryHint: 'Utilities' },
  { name: 'Con Edison',      keywords: ['con ed', 'con edison', 'coned'],                   logoUrl: logo('coned.com'),          categoryHint: 'Utilities' },
  { name: 'Pacific Gas & Electric', keywords: ['pge', 'pg&e', 'pacific gas'],              logoUrl: logo('pge.com'),            categoryHint: 'Utilities' },
  { name: 'Dominion Energy', keywords: ['dominion', 'dominion energy'],                    logoUrl: logo('dominionenergy.com'), categoryHint: 'Utilities' },
  { name: 'National Grid',   keywords: ['national grid', 'nationalgrid'],                  logoUrl: logo('nationalgrid.com'),   categoryHint: 'Utilities' },
  { name: 'Ameren',          keywords: ['ameren'],                                           logoUrl: logo('ameren.com'),         categoryHint: 'Utilities' },
  { name: 'Evergy',          keywords: ['evergy', 'westar', 'kcpl'],                        logoUrl: logo('evergy.com'),         categoryHint: 'Utilities' },
  { name: 'American Water',  keywords: ['american water', 'amwater'],                       logoUrl: logo('amwater.com'),        categoryHint: 'Utilities' },

  // ── Insurance ──────────────────────────────────────────────
  { name: 'State Farm',      keywords: ['state farm', 'statefarm'],                         logoUrl: logo('statefarm.com'),      categoryHint: 'Insurance' },
  { name: 'Geico',           keywords: ['geico'],                                             logoUrl: logo('geico.com'),          categoryHint: 'Insurance' },
  { name: 'Progressive',     keywords: ['progressive'],                                       logoUrl: logo('progressive.com'),    categoryHint: 'Insurance' },
  { name: 'Allstate',        keywords: ['allstate'],                                          logoUrl: logo('allstate.com'),       categoryHint: 'Insurance' },
  { name: 'USAA',            keywords: ['usaa'],                                               logoUrl: logo('usaa.com'),           categoryHint: 'Insurance' },
  { name: 'Nationwide',      keywords: ['nationwide'],                                         logoUrl: logo('nationwide.com'),     categoryHint: 'Insurance' },
  { name: 'Liberty Mutual',  keywords: ['liberty mutual', 'libertymutual'],                   logoUrl: logo('libertymutual.com'),  categoryHint: 'Insurance' },
  { name: 'Farmers',         keywords: ['farmers', 'farmers insurance'],                       logoUrl: logo('farmers.com'),        categoryHint: 'Insurance' },
  { name: 'Blue Cross',      keywords: ['blue cross', 'bcbs', 'bluecross', 'anthem'],         logoUrl: logo('bcbs.com'),           categoryHint: 'Insurance' },
  { name: 'Cigna',           keywords: ['cigna'],                                               logoUrl: logo('cigna.com'),          categoryHint: 'Insurance' },
  { name: 'Aetna',           keywords: ['aetna'],                                               logoUrl: logo('aetna.com'),          categoryHint: 'Insurance' },
  { name: 'UnitedHealth',    keywords: ['united health', 'unitedhealth', 'uhc'],               logoUrl: logo('uhc.com'),            categoryHint: 'Insurance' },

  // ── Housing / Mortgage ─────────────────────────────────────
  { name: 'Rocket Mortgage',    keywords: ['rocket mortgage', 'quicken loans', 'rocket'],  logoUrl: logo('rocketmortgage.com'),   categoryHint: 'Housing' },
  { name: 'Chase Mortgage',     keywords: ['chase mortgage', 'chase home', 'jpmorgan'],    logoUrl: logo('chase.com'),             categoryHint: 'Housing' },
  { name: 'Wells Fargo Home',   keywords: ['wells fargo mortgage', 'wells fargo home'],    logoUrl: logo('wellsfargo.com'),        categoryHint: 'Housing' },
  { name: 'Bank of America Mortgage', keywords: ['bofa mortgage', 'boa mortgage', 'bank of america home'], logoUrl: logo('bankofamerica.com'), categoryHint: 'Housing' },
  { name: 'Mr. Cooper',         keywords: ['mr cooper', 'mr. cooper', 'nationstar'],        logoUrl: logo('mrcooper.com'),          categoryHint: 'Housing' },
  { name: 'loanDepot',          keywords: ['loandepot', 'loan depot'],                       logoUrl: logo('loandepot.com'),         categoryHint: 'Housing' },

  // Finance / credit cards
  { name: 'Chase',           keywords: ['chase', 'jpmorgan', 'jp morgan', 'chase card', 'chase credit card'], logoUrl: logo('chase.com'),            categoryHint: 'Credit Cards' },
  { name: 'Capital One',     keywords: ['capital one', 'capitalone', 'capital one card'],     logoUrl: logo('capitalone.com'),        categoryHint: 'Credit Cards' },
  { name: 'American Express',keywords: ['american express', 'amex', 'american express card'], logoUrl: logo('americanexpress.com'),   categoryHint: 'Credit Cards' },
  { name: 'Discover',        keywords: ['discover', 'discover card'],                         logoUrl: logo('discover.com'),          categoryHint: 'Credit Cards' },
  { name: 'Citi',            keywords: ['citi', 'citibank', 'citi card'],                     logoUrl: logo('citi.com'),              categoryHint: 'Credit Cards' },
  { name: 'Synchrony',       keywords: ['synchrony', 'synchrony bank', 'synchrony card'],     logoUrl: logo('synchrony.com'),         categoryHint: 'Credit Cards' },
  { name: 'Barclays',        keywords: ['barclays', 'barclaycard'],                           logoUrl: logo('barclaysus.com'),        categoryHint: 'Credit Cards' },
  { name: 'U.S. Bank',       keywords: ['us bank', 'u.s. bank', 'usb card'],                  logoUrl: logo('usbank.com'),            categoryHint: 'Credit Cards' },
  { name: 'PayPal Credit',   keywords: ['paypal credit', 'paypal card', 'paypal mastercard'], logoUrl: logo('paypal.com'),            categoryHint: 'Credit Cards' },
  { name: 'Apple Card',      keywords: ['apple card', 'goldman sachs apple'],                 logoUrl: logo('apple.com'),             categoryHint: 'Credit Cards' },
  { name: 'Affirm',          keywords: ['affirm', 'affirm loan', 'affirm payment'],           logoUrl: logo('affirm.com'),            categoryHint: 'Credit Cards' },
  { name: 'Klarna',          keywords: ['klarna', 'klarna payment'],                          logoUrl: logo('klarna.com'),            categoryHint: 'Credit Cards' },
  { name: 'Afterpay',        keywords: ['afterpay', 'after pay'],                             logoUrl: logo('afterpay.com'),          categoryHint: 'Credit Cards' },

  // Retail store cards
  { name: 'Target RedCard',       keywords: ['target redcard', 'target card', 'redcard'],       logoUrl: logo('target.com'),           categoryHint: 'Shopping' },
  { name: 'Walmart Card',         keywords: ['walmart card', 'walmart credit'],                 logoUrl: logo('walmart.com'),          categoryHint: 'Shopping' },
  { name: 'Amazon Store Card',    keywords: ['amazon store card', 'amazon card', 'amazon credit'], logoUrl: logo('amazon.com'),        categoryHint: 'Shopping' },
  { name: 'Best Buy Card',        keywords: ['best buy card', 'bestbuy card', 'best buy credit'], logoUrl: logo('bestbuy.com'),        categoryHint: 'Shopping' },
  { name: 'Home Depot Card',      keywords: ['home depot card', 'homedepot card', 'home depot credit'], logoUrl: logo('homedepot.com'), categoryHint: 'Shopping' },
  { name: "Lowe's Card",          keywords: ['lowes card', "lowe's card", 'lowes credit'],      logoUrl: logo('lowes.com'),            categoryHint: 'Shopping' },
  { name: "Macy's Card",          keywords: ['macys card', "macy's card", 'macys credit'],      logoUrl: logo('macys.com'),            categoryHint: 'Shopping' },
  { name: "Kohl's Card",          keywords: ['kohls card', "kohl's card", 'kohls charge'],      logoUrl: logo('kohls.com'),            categoryHint: 'Shopping' },
  { name: 'Costco Anywhere Visa', keywords: ['costco card', 'costco visa', 'costco anywhere'],  logoUrl: logo('costco.com'),           categoryHint: 'Shopping' },
  { name: "Sam's Club Card",      keywords: ['sams club card', "sam's club card", 'sams mastercard'], logoUrl: logo('samsclub.com'), categoryHint: 'Shopping' },
  { name: 'Nordstrom Card',       keywords: ['nordstrom card', 'nordstrom credit'],             logoUrl: logo('nordstrom.com'),        categoryHint: 'Shopping' },
  { name: 'Sephora Card',         keywords: ['sephora card', 'sephora credit'],                 logoUrl: logo('sephora.com'),          categoryHint: 'Shopping' },
  { name: 'Ulta Card',            keywords: ['ulta card', 'ulta credit', 'ultamate rewards card'], logoUrl: logo('ulta.com'),         categoryHint: 'Shopping' },
  { name: 'Wayfair Card',         keywords: ['wayfair card', 'wayfair credit'],                 logoUrl: logo('wayfair.com'),          categoryHint: 'Shopping' },

  // ── Transport ──────────────────────────────────────────────
  { name: 'Tesla Finance',   keywords: ['tesla', 'tesla finance', 'tesla loan'],            logoUrl: logo('tesla.com'),          categoryHint: 'Transport' },
  { name: 'Toyota Financial',keywords: ['toyota financial', 'toyota finance', 'tfs'],       logoUrl: logo('toyota.com'),         categoryHint: 'Transport' },
  { name: 'Ford Credit',     keywords: ['ford credit', 'ford motor credit'],                 logoUrl: logo('ford.com'),           categoryHint: 'Transport' },
  { name: 'GM Financial',    keywords: ['gm financial', 'general motors financial'],         logoUrl: logo('gmfinancial.com'),    categoryHint: 'Transport' },
  { name: 'E-ZPass',         keywords: ['ezpass', 'e-zpass', 'ez pass', 'ipass'],           logoUrl: logo('e-zpass.com'),        categoryHint: 'Transport' },

  // ── Healthcare ─────────────────────────────────────────────
  { name: 'CVS',             keywords: ['cvs', 'cvs pharmacy'],                              logoUrl: logo('cvs.com'),            categoryHint: 'Healthcare' },
  { name: 'Walgreens',       keywords: ['walgreens'],                                          logoUrl: logo('walgreens.com'),      categoryHint: 'Healthcare' },

  // ── Education ──────────────────────────────────────────────
  { name: 'Sallie Mae',      keywords: ['sallie mae', 'salliemae', 'student loan'],          logoUrl: logo('salliemae.com'),      categoryHint: 'Education' },
  { name: 'Navient',         keywords: ['navient'],                                            logoUrl: logo('navient.com'),        categoryHint: 'Education' },
  { name: 'Chegg',           keywords: ['chegg'],                                               logoUrl: logo('chegg.com'),          categoryHint: 'Education' },

  // ── Gyms / Fitness ─────────────────────────────────────────
  { name: 'Planet Fitness',  keywords: ['planet fitness', 'planet'],                          logoUrl: logo('planetfitness.com'),  categoryHint: 'Healthcare' },
  { name: 'LA Fitness',      keywords: ['la fitness', 'lafitness'],                            logoUrl: logo('lafitness.com'),      categoryHint: 'Healthcare' },
  { name: 'Peloton',         keywords: ['peloton'],                                             logoUrl: logo('onepeloton.com'),     categoryHint: 'Healthcare' },
  { name: 'Apple Fitness+',  keywords: ['apple fitness', 'fitness+'],                          logoUrl: logo('apple.com'),          categoryHint: 'Healthcare' },

  // ── Cloud / Tech subscriptions ─────────────────────────────
  { name: 'iCloud',          keywords: ['icloud', 'apple icloud', 'apple storage'],            logoUrl: logo('icloud.com'),         categoryHint: 'Streaming' },
  { name: 'Google One',      keywords: ['google one', 'google storage', 'google drive'],       logoUrl: logo('google.com'),         categoryHint: 'Streaming' },
  { name: 'Microsoft 365',   keywords: ['microsoft', 'office 365', 'microsoft 365', 'office'], logoUrl: logo('microsoft.com'),     categoryHint: 'Streaming' },
  { name: 'Adobe',           keywords: ['adobe', 'creative cloud', 'adobe cc'],                 logoUrl: logo('adobe.com'),          categoryHint: 'Streaming' },
  { name: 'Dropbox',         keywords: ['dropbox'],                                              logoUrl: logo('dropbox.com'),        categoryHint: 'Streaming' },
];

// ── Fuzzy search ───────────────────────────────────────────────

/**
 * Find biller entries matching the query string.
 * Returns up to `limit` results sorted by relevance (exact keyword match first).
 */
export function findBillers(query: string, limit = 5): BillerEntry[] {
  const q = query.toLowerCase().trim();
  if (!q || q.length < 2) return [];

  const scored = BILLER_LIBRARY.map((entry) => {
    let score = 0;
    // Exact name match
    if (entry.name.toLowerCase() === q) score += 100;
    // Name starts with query
    if (entry.name.toLowerCase().startsWith(q)) score += 50;
    // Name includes query
    if (entry.name.toLowerCase().includes(q)) score += 20;
    // Keyword exact match
    for (const kw of entry.keywords) {
      if (kw === q) score += 80;
      else if (kw.startsWith(q)) score += 30;
      else if (kw.includes(q)) score += 10;
    }
    return { entry, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.entry);
}
