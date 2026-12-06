// Sample stories showing the layout. In the full build these come from the news job
// (contracts/jobs.md) with a real source name and link.
export interface Story {
  id: string;
  tag: 'Rates' | 'Tech & prices' | 'Housing' | 'Markets';
  when: string;
  impact: string;
  source: string;
  url: string;
  relevantIf?: 'stocks' | 'chips';
  title: string;
  summary: string;
  chain: string[];
  you: string;
  act: string;
  terms: [string, string][];
}

export const STORIES: Story[] = [
  {
    id: 'rates-hold', tag: 'Rates', when: '2h ago', impact: 'High impact on savers', source: 'Sample source', url: 'https://www.mas.gov.sg/',
    title: 'Central banks signal rate cuts are on hold',
    summary: 'Policymakers say prices are still rising faster than they would like, so borrowing costs will stay where they are for now.',
    chain: ['Prices still rising', 'Rates stay high', 'Banks keep savings rates up', 'Loans stay pricey'],
    you: 'Your savings account and fixed deposits keep earning a decent rate a little longer. But car loans, renovation loans and credit card debt stay expensive.',
    act: 'If you have cash sitting idle, compare fixed deposit and T-bill rates. Pay off card balances first, as those cost far more than savings earn.',
    terms: [['Interest rate', 'The price of borrowing money, and the reward for saving it.'], ['Fixed deposit', 'Money you leave with a bank for a set time, say 6 or 12 months, at a set interest rate.']],
  },
  {
    id: 'ai-chips', tag: 'Tech & prices', when: '5h ago', impact: 'Medium impact on spending', source: 'Sample source', url: 'https://www.example.com/', relevantIf: 'chips',
    title: 'AI boom drives up demand for memory chips',
    summary: 'Companies building AI are buying huge numbers of chips, and chipmakers are struggling to keep up.',
    chain: ['AI needs more chips', 'Chip shortage', 'Gadgets cost more', 'Prices creep up'],
    you: 'That new phone, laptop or console may cost more next year, and some upgrades may be delayed. It also feeds into wider inflation, little by little.',
    act: 'If you need a new laptop for work or school, buying sooner may beat waiting. If you can wait, put a little aside each month so the price is not a surprise.',
    terms: [['Inflation', 'When the same S$10 buys less than it did last year.']],
  },
  {
    id: 'resale-flats', tag: 'Housing', when: 'Yesterday', impact: 'High impact on first-time buyers', source: 'Sample source', url: 'https://www.hdb.gov.sg/',
    title: 'Resale flat prices keep climbing',
    summary: 'Demand from young couples is outpacing the supply of flats that have reached their minimum occupation period.',
    chain: ['More buyers', 'Fewer flats', 'Higher prices', 'Bigger down payment'],
    you: 'If you plan to buy a home in the next few years, you will likely need a larger down payment than people did even three years ago.',
    act: 'If a home is in your plans, start setting money aside now. Even S$300 a month adds up to over S$10,000 in three years.',
    terms: [['Minimum occupation period', 'How long owners must live in a flat before they are allowed to sell it.']],
  },
  {
    id: 'tariffs', tag: 'Markets', when: '2 days ago', impact: 'Low impact unless you invest', source: 'Sample source', url: 'https://www.example.com/', relevantIf: 'stocks',
    title: 'Stock markets swing as investors weigh trade tariffs',
    summary: 'Markets fell on Monday and recovered by Wednesday as traders reacted to new tariff headlines.',
    chain: ['New tariffs', 'Uncertainty', 'Markets swing', 'Your portfolio wobbles'],
    you: 'If your investments dipped this week, that is normal. Short swings rarely matter if you are investing for five years or more.',
    act: 'Avoid selling in a panic. Check the Investments tab to see your long-term trend, not just this week.',
    terms: [['Tariff', 'A tax on goods brought in from another country, which usually makes them cost more.']],
  },
];

export const GLOSSARY: [string, string][] = [
  ['Interest rate', 'The price of borrowing money, and the reward for saving it.'],
  ['Inflation', 'When the same S$10 buys less than it did last year.'],
  ['Recession', 'When the economy shrinks for a while. Jobs get harder to find.'],
  ['Yield', 'What an investment pays you each year, as a percentage.'],
  ['Utilisation', 'How much of your credit limit you are using. Lower is better for your credit score.'],
];
