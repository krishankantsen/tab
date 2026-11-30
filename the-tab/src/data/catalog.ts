import type { CatalogItem, CategoryId, PresetProfile } from '../types/tab';

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  streaming: 'Streaming',
  'ai-work': 'AI & Work',
  'food-delivery': 'Food & Delivery',
  fitness: 'Fitness',
  lifestyle: 'Lifestyle',
  gaming: 'Games & Social',
  learning: 'Learning & Reading',
  home: 'Home & Money',
};

export const CATEGORY_TAGLINES: Record<CategoryId, string> = {
  streaming: 'So many shows you are "getting to"',
  'ai-work': 'Renting intelligence, storage and a second brain',
  'food-delivery': 'The convenience tax, itemized',
  fitness: 'Paying monthly to feel guilty',
  lifestyle: 'Memberships you forgot you had',
  gaming: 'Hundreds of games, one that you play',
  learning: 'Knowledge is priceless. The apps have a price.',
  home: 'Boring bills that quietly add up',
};

export const CATEGORY_ORDER: CategoryId[] = [
  'streaming',
  'ai-work',
  'food-delivery',
  'fitness',
  'lifestyle',
  'gaming',
  'learning',
  'home',
];

type Freq = CatalogItem['frequency'];
const c = (
  id: string,
  name: string,
  category: CategoryId,
  price: number,
  frequency: Freq,
  note: string,
  mark: string,
  color: string
): CatalogItem => ({ id, name, category, price, frequency, note, mark, color });

const USD_CATALOG_ITEMS: CatalogItem[] = [
  // Streaming & media
  c('netflix', 'Netflix Ad-Free', 'streaming', 17.99, 'monthly', 'Standard HD without ads', 'N', '#ff4b4b'),
  c('spotify', 'Spotify Premium', 'streaming', 11.99, 'monthly', 'Individual music & podcasts', 'S', '#5dff8f'),
  c('youtube', 'YouTube Premium', 'streaming', 13.99, 'monthly', 'Skipping 15-sec ads since 2022', 'Y', '#ff6a3d'),
  c('hbo-max', 'Max Ad-Free', 'streaming', 16.99, 'monthly', 'Sunday night prestige TV tax', 'M', '#9d7dff'),
  c('disney-bundle', 'Disney+ & Hulu', 'streaming', 19.99, 'monthly', 'Duo ad-free streaming bundle', 'D+', '#4fc3ff'),
  c('apple-tv', 'Apple TV+', 'streaming', 9.99, 'monthly', 'Kept it after one good sci-fi show', 'TV', '#e8e8ee'),
  c('paramount', 'Paramount+', 'streaming', 11.99, 'monthly', 'Signed up for one game. Never left.', 'P+', '#4d7cff'),
  c('peacock', 'Peacock Premium', 'streaming', 13.99, 'monthly', 'For the one show everyone mentioned', 'PK', '#ffd23f'),
  c('crunchyroll', 'Crunchyroll', 'streaming', 9.99, 'monthly', 'Watchlist: 214. Watched: 3.', 'CR', '#ff9a3d'),
  c('youtube-tv', 'YouTube TV', 'streaming', 82.99, 'monthly', 'Cable, but with extra steps', 'TV', '#ff4b4b'),
  c('audible', 'Audible', 'learning', 14.95, 'monthly', '7 unread audiobooks, 0 regrets', 'A', '#ffb84d'),
  c('kindle', 'Kindle Unlimited', 'learning', 11.99, 'monthly', 'Currently reading: nothing', 'K', '#ffa94d'),

  // AI & work
  c('ai-chat-pro', 'AI Chat Pro', 'ai-work', 20, 'monthly', 'Flagship assistant subscription', 'AI', '#c8ff2e'),
  c('ai-coding', 'AI Code Editor', 'ai-work', 20, 'monthly', 'Autocomplete & agent credits', '</>', '#7dffd1'),
  c('github-copilot', 'GitHub Copilot', 'ai-work', 10, 'monthly', 'A second pair of (silicon) hands', 'GH', '#b9b9c6'),
  c('icloud', 'iCloud+ 2TB', 'ai-work', 9.99, 'monthly', '47,000 screenshots you never delete', 'iC', '#6fc2ff'),
  c('adobe', 'Adobe Creative Cloud', 'ai-work', 59.99, 'monthly', 'Includes a scary cancellation fee', 'Ad', '#ff4b4b'),
  c('notion', 'Notion Plus', 'ai-work', 10, 'monthly', 'Second brain you reorganize quarterly', 'No', '#f2f2f2'),
  c('linkedin', 'LinkedIn Premium', 'ai-work', 29.99, 'monthly', 'Seeing who viewed your profile', 'in', '#4d9bff'),
  c('canva', 'Canva Pro', 'ai-work', 15, 'monthly', 'Made one flyer. In 2023.', 'Cv', '#6df0ff'),
  c('figma', 'Figma Pro', 'ai-work', 15, 'monthly', 'Where good ideas get 40 frames', 'Fg', '#ff7de9'),
  c('zoom', 'Zoom Pro', 'ai-work', 15.99, 'monthly', 'Meetings that could have been emails', 'Z', '#4d8bff'),
  c('dropbox', 'Dropbox Plus', 'ai-work', 11.99, 'monthly', 'Syncing files from 2019', 'Db', '#4d7cff'),
  c('1password', '1Password', 'ai-work', 2.99, 'monthly', 'The only responsible purchase here', '1P', '#6fc2ff'),
  c('grammarly', 'Grammarly Premium', 'ai-work', 12, 'monthly', 'Tells you "very" is weak', 'G', '#5dff8f'),

  // Food, caffeine & delivery
  c('daily-coffee', 'Iced Coffee / Matcha', 'food-delivery', 6.5, 'daily', 'Little treat economy', 'IC', '#d9a066'),
  c('uber-one', 'Uber One', 'food-delivery', 9.99, 'monthly', '$0 delivery fee, still $9 in fees', 'U1', '#e8e8ee'),
  c('dashpass', 'DoorDash DashPass', 'food-delivery', 9.99, 'monthly', 'Late-night burrito infrastructure', 'DD', '#ff5b4b'),
  c('takeout-habit', 'Weekly Delivery Fees', 'food-delivery', 18, 'weekly', 'Service fees + tips on 2 orders/wk', '$$', '#ffd23f'),
  c('hellofresh', 'Meal Kit Box', 'food-delivery', 60, 'weekly', 'Cooked twice. Froze the rest.', 'MK', '#8dff5d'),
  c('instacart', 'Instacart+', 'food-delivery', 9.99, 'monthly', 'Pays you back in forgotten limes', 'IN', '#5dff8f'),
  c('snacks', 'Snacks & Vending', 'food-delivery', 4, 'daily', 'It is "just a dollar" 22 times a month', 'SN', '#ffb84d'),
  c('gopuff', 'Late-Night Convenience', 'food-delivery', 25, 'weekly', 'Ice cream, chargers, regret', 'GP', '#4fc3ff'),
  c('wine-club', 'Wine Club', 'food-delivery', 60, 'monthly', 'Twelve bottles, all "for guests"', 'WC', '#c26bff'),

  // Fitness & wellness
  c('gym-standard', 'Local Gym Membership', 'fitness', 49, 'monthly', 'Visited twice in January', 'GY', '#ff7d4b'),
  c('boutique-fitness', 'Pilates / ClassPass', 'fitness', 89, 'monthly', 'High-status sweating', 'PL', '#ff9bd5'),
  c('strava', 'Strava / Fitness App', 'fitness', 79.99, 'yearly', 'If it is not logged, it did not count', 'ST', '#ff6a3d'),
  c('sleep-meditation', 'Sleep & Ring App', 'fitness', 5.99, 'monthly', 'Paying monthly to hear you slept badly', 'ZZ', '#9d7dff'),
  c('peloton', 'Peloton All-Access', 'fitness', 44, 'monthly', 'A very expensive coat rack', 'PE', '#ff4b4b'),
  c('calm', 'Calm / Headspace', 'fitness', 69.99, 'yearly', 'Paying to breathe, officially', 'Cm', '#4fc3ff'),
  c('whoop', 'Whoop Band', 'fitness', 30, 'monthly', 'Rates your recovery. Judges your wine.', 'WH', '#e8e8ee'),
  c('mfp', 'Calorie Tracker Premium', 'fitness', 19.99, 'monthly', 'Logged breakfast. Abandoned lunch.', 'CT', '#5dff8f'),

  // Lifestyle & misc
  c('amazon-prime', 'Amazon Prime', 'lifestyle', 139, 'yearly', 'Two-day shipping on things you forgot', 'Pr', '#4fc3ff'),
  c('nyt-games', 'NYT All Access', 'learning', 17, 'monthly', 'Wordle, Connections & Recipes', 'NY', '#f2f2f2'),
  c('costco', 'Costco Membership', 'lifestyle', 65, 'yearly', 'Went for paper towels. Left with a kayak.', 'Co', '#ff4b4b'),
  c('walmart-plus', 'Walmart+', 'lifestyle', 12.95, 'monthly', 'Free delivery, expensive habits', 'W+', '#4d9bff'),
  c('tinder', 'Dating App Premium', 'lifestyle', 24.99, 'monthly', 'Hope, billed monthly', 'DA', '#ff7d9b'),
  c('substack', 'Newsletters & Substack', 'lifestyle', 8, 'monthly', 'Subscribed. Skimmed. Archived.', 'SB', '#ff9a3d'),
  c('patreon', 'Patreon / Creators', 'lifestyle', 15, 'monthly', 'Supporting art. Feels good, costs more.', 'PA', '#ff6a5b'),
  c('vpn', 'VPN', 'lifestyle', 12.99, 'monthly', 'Protects you from nothing in particular', 'VP', '#6fffd1'),
  c('phone-insurance', 'Phone Insurance', 'lifestyle', 15, 'monthly', 'Cracked screen: 0. Peace of mind: 1.', 'PI', '#b9b9c6'),
  c('car-wash', 'Car Wash Club', 'lifestyle', 25, 'monthly', 'Unlimited washes. Used 1.', 'CW', '#4fc3ff'),

  // Games & social
  c('game-pass', 'Cloud Game Pass', 'gaming', 19.99, 'monthly', '400 games, still playing one', 'GP', '#5dff8f'),
  c('discord-nitro', 'Discord Nitro', 'gaming', 9.99, 'monthly', 'Animated profile banner privileges', 'DN', '#9d9dff'),
  c('ps-plus', 'PlayStation Plus', 'gaming', 17.99, 'monthly', 'Free games you never download', 'PS', '#4d7cff'),
  c('nintendo-online', 'Nintendo Online', 'gaming', 3.99, 'monthly', 'For one round of Mario Kart', 'NO', '#ff4b4b'),
  c('steam', 'Steam Sale Impulse', 'gaming', 25, 'monthly', 'Backlog: 312 games. Bought 4 more.', 'SM', '#6fc2ff'),
  c('twitch', 'Twitch Subs', 'gaming', 9.98, 'monthly', 'Two streamers who know your name', 'TW', '#b07dff'),
  c('chess', 'Chess.com Diamond', 'learning', 14.99, 'monthly', 'Rating: still 800', 'CH', '#8dff5d'),

  // Home & money
  c('internet', 'Home Internet', 'home', 70, 'monthly', 'Speed: "up to". Reality: Wi-Fi dead zone.', 'WF', '#4fc3ff'),
  c('phone-plan', 'Phone Plan', 'home', 75, 'monthly', 'Unlimited data. Used mostly on Wi-Fi.', 'PH', '#c8ff2e'),
  c('ring', 'Doorbell Cloud Plan', 'home', 4.99, 'monthly', 'Records the mail carrier, in 4K', 'RG', '#4d9bff'),
  c('storage-unit', 'Storage Unit', 'home', 120, 'monthly', 'Holding things you will never open', 'SU', '#ffb84d'),
  c('card-fee', 'Credit Card Annual Fee', 'home', 95, 'yearly', 'For the lounge you visited once', 'CC', '#ffd23f'),
  c('budget-app', 'Budgeting App', 'home', 6, 'monthly', 'Tracks the money you keep spending', 'BA', '#5dff8f'),
  c('tesla-conn', 'Car Connectivity Plan', 'home', 9.99, 'monthly', 'Maps. In a car. That has a screen.', 'CN', '#ff4b4b'),
  c('lawn', 'Lawn / Cleaning Service', 'home', 90, 'monthly', 'Outsourced. Still guilty.', 'LC', '#8dff5d'),
];

export const PRESET_PROFILES: PresetProfile[] = [
  {
    id: 'typical-2026',
    name: 'Typical 2026',
    description: 'The average modern stack most people forget they pay for.',
    hourlyRate: 32,
    itemIds: [
      'netflix',
      'spotify',
      'youtube',
      'ai-chat-pro',
      'icloud',
      'amazon-prime',
      'uber-one',
      'gym-standard',
    ],
  },
  {
    id: 'ai-builder',
    name: 'AI Power User',
    description: 'Two AI subscriptions, cloud backups, creative tools, and zero ads.',
    hourlyRate: 58,
    itemIds: [
      'ai-chat-pro',
      'ai-coding',
      'icloud',
      'notion',
      'adobe',
      'spotify',
      'youtube',
      'amazon-prime',
      'nyt-games',
    ],
  },
  {
    id: 'streaming-hoarder',
    name: 'All-In Maximalist',
    description: 'Every streaming tier, delivery pass, boutique gym, and treat.',
    hourlyRate: 38,
    itemIds: [
      'netflix',
      'spotify',
      'youtube',
      'hbo-max',
      'disney-bundle',
      'apple-tv',
      'ai-chat-pro',
      'icloud',
      'daily-coffee',
      'uber-one',
      'dashpass',
      'takeout-habit',
      'boutique-fitness',
      'amazon-prime',
      'game-pass',
    ],
  },
  {
    id: 'blank',
    name: 'Blank Slate',
    description: 'Start from $0.00 and ring up only what hits your statement.',
    hourlyRate: 32,
    itemIds: [],
  },
];

export interface EquivalenceBenchmark {
  id: string;
  label: string;
  unitCost: number;
  unitLabel: string;
  basis: 'annual' | 'tenYear';
}

export const EQUIVALENCE_BENCHMARKS: EquivalenceBenchmark[] = [
  {
    id: 'tokyo-flights',
    label: 'Round-trip flights to Tokyo',
    unitCost: 1150,
    unitLabel: 'flights',
    basis: 'annual',
  },
  {
    id: 'nice-dinners',
    label: 'Long dinners with friends',
    unitCost: 85,
    unitLabel: 'dinners',
    basis: 'annual',
  },
  {
    id: 'rent-months',
    label: 'Months of apartment rent',
    unitCost: 2100,
    unitLabel: 'months',
    basis: 'tenYear',
  },
  {
    id: 'used-miata',
    label: 'Used weekend roadsters ($16k)',
    unitCost: 16000,
    unitLabel: 'cars',
    basis: 'tenYear',
  },
];

/** Regional estimates; editable by the user, not live provider quotes. */
/** Resolve explicit share currency before the saved preference; legacy shares use USD. */
function resolveCurrency(): 'USD' | 'INR' {
  if (typeof window === 'undefined') return 'USD';
  const params = new URLSearchParams(window.location.search);
  if (params.has('currency')) return params.get('currency') === 'INR' ? 'INR' : 'USD';
  if (['i', 'c', 'n', 'r'].some(key => params.has(key))) return 'USD';
  try { return window.localStorage.getItem('tab-currency') === 'INR' ? 'INR' : 'USD'; } catch { return 'USD'; }
}
export const currency = resolveCurrency();
export const currencySymbol = currency === 'INR' ? '₹' : '$';
const indiaPrices: Record<string, number> = { netflix:499, spotify:139, youtube:149, 'apple-tv':99, crunchyroll:99, audible:199, kindle:169, 'ai-chat-pro':1999, icloud:749, 'amazon-prime':1499, 'daily-coffee':150, snacks:50, 'gym-standard':1500, internet:799, 'phone-plan':299, 'takeout-habit':100, 'boutique-fitness':3000, 'ps-plus':849, steam:500, 'card-fee':1000 };
const indiaNames: Record<string,string> = { 'hbo-max':'JioHotstar', 'disney-bundle':'SonyLIV', 'uber-one':'Swiggy One', dashpass:'Zomato Gold' };
Object.assign(indiaPrices, {'hbo-max':299,'disney-bundle':399,'uber-one':149,dashpass:99});
export const CATALOG_ITEMS = USD_CATALOG_ITEMS.map(item => currency === 'USD' ? item : ({ ...item, name: indiaNames[item.id] ?? item.name, price: indiaPrices[item.id] ?? Math.round(item.price * 85), note: indiaNames[item.id] ? 'Regional alternative — estimated price' : item.note.replace(/\$\d+(?:\.\d+)?/g, 'a charge') }));
if (currency === 'INR') {
  PRESET_PROFILES.forEach(preset => { preset.hourlyRate = Math.round(preset.hourlyRate * 15); });
  const costs = [45000, 1200, 20000, 800000];
  EQUIVALENCE_BENCHMARKS.forEach((benchmark, index) => { benchmark.unitCost = costs[index]; });
  EQUIVALENCE_BENCHMARKS[3].label = 'Used cars';
}
