import type { Category } from '@/data/types';

/** Keyword rules for Singapore merchants first, then general words. First match wins. */
const RULES: [RegExp, Category][] = [
  [/grab\s*food|food\s*panda|deliveroo|gojek\s*food|mcdonald|kfc|burger king|subway|starbucks|coffee bean|toast box|ya kun|kopi|cafe|café|restaurant|bistro|bakery|bread ?talk|koufu|kopitiam|food ?court|hawker|foodfare|food republic|bubble ?tea|koi\b|liho|chicha|gong ?cha|playmade|mixue|sushi|ramen|pizza|domino|jollibee|din tai fung|old chang kee|sweetgreen|salad|eatery|dining|food/i, 'Food & Drink'],
  [/fairprice|ntuc|cold storage|giant\b|sheng siong|don don donki|redmart|prime supermarket|hao mart|market place|supermarket|grocer|mustafa|7-?eleven|cheers\b/i, 'Groceries'],
  [/grab(?!\s*food)|gojek|comfort ?delgro|citycab|tada\b|ryde\b|zig\b|simplygo|transitlink|\bmrt\b|\bsmrt\b|sbs transit|\bbus\b|ez-?link|parking|carpark|esso|shell|caltex|spc\b|sinopec|petrol|\berp\b|uber|lyft/i, 'Transport'],
  [/singtel|starhub|\bm1\b|circles\.?life|giga\b|simba|myrepublic|netflix|spotify|disney|youtube premium|apple\.com|icloud|google (one|storage|play)|amazon prime|microsoft|adobe|sp services|sp group|town council|insurance|\baia\b|prudential|great eastern|income insurance|ntuc income|chatgpt|openai|subscription/i, 'Bills'],
  [/golden village|\bgv\b|shaw theatres|cathay|filmgarde|steam|playstation|nintendo|xbox|epic games|klook|sistic|ticketmaster|concert|cinema|karaoke|bowling|museum|zoo|universal studios|timezone|arcade/i, 'Entertainment'],
  [/guardian|watsons|unity pharmacy|pharmacy|clinic|hospital|medical|dental|polyclinic|raffles medical|parkway|gym|fitness|anytime fitness|activesg|classpass|yoga|optical/i, 'Health'],
  [/singapore airlines|\bsia\b|scoot|jetstar|airasia|cathay pacific|emirates|qantas|airline|airways|agoda|booking\.com|expedia|trip\.com|airbnb|hotel|resort|travel|changi|duty free/i, 'Travel'],
  [/shopee|lazada|amazon|qoo10|taobao|uniqlo|zara|h&m|cotton on|charles & keith|love bonito|ikea|courts|best denki|harvey norman|challenger|popular book|kinokuniya|daiso|muji|decathlon|sephora|apple store|samsung|nike|adidas/i, 'Shopping'],
];

export function categorize(description: string): { category: Category; sure: boolean } {
  for (const [re, cat] of RULES) if (re.test(description)) return { category: cat, sure: true };
  return { category: 'Shopping', sure: false };
}

/** A payment to a credit card from a bank account, or a card's "payment received" line. Counted in the totals, not as spending or income. */
export function isCardRepayment(description: string) {
  return /(credit card|card payment|card bill|payment\s*-?\s*thank you|payment received|bill payment.*(card|visa|master|amex)|(visa|mastercard|amex).*payment|auto ?pay|giro payment.*card)/i.test(description);
}

/** Transfers between the user's own accounts. Counted in the totals, not as spending or income. */
export function isOwnTransfer(description: string) {
  return /(own account|between (my|own) accounts|to savings|from savings|internal transfer)/i.test(description);
}

export function cleanMerchant(description: string) {
  return description
    .replace(/\b(POS|NETS|VISA|MASTERCARD|DEBIT|PURCHASE|TRANSACTION|CARD ENDING \d+|XX+\d+|REF[:\s]*\w+)\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 60) || description.slice(0, 60);
}
