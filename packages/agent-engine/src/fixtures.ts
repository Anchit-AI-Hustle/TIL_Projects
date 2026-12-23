// Invented stories for testing. Headlines say so, links go nowhere real, and
// none of the figures describe an actual event.
import { NewsItem, type Stage } from './types.ts';

const item = (id: string, fields: Partial<NewsItem> & Pick<NewsItem, 'headline' | 'body'>): NewsItem =>
  NewsItem.parse({
    id,
    source: 'et',
    topics: [],
    entities: [],
    publishedAt: '2026-12-22T04:30:00Z',
    url: `https://example.com/sample-news/${id}`,
    materialityScore: 50,
    sourceCount: 1,
    movePercent: null,
    isBreaking: false,
    sentiment: 'neutral',
    isSample: true,
    ...fields,
    headline: `[Sample] ${fields.headline}`,
  });

const ratesStory = {
  topics: ['banking rates'], entities: ['RBI'], materialityScore: 94, sourceCount: 4, isBreaking: true,
} satisfies Partial<NewsItem>;

export const SAMPLE_NEWS: NewsItem[] = [
  item('rbi-cut', { ...ratesStory, headline: 'RBI cuts repo rate by 25 basis points', body: 'The Reserve Bank of India lowered the repo rate. Liquidity stance unchanged.' }),
  item('rbi-opinion', { ...ratesStory, headline: 'Opinion: what the repo rate cut really means', body: 'A columnist reads the RBI decision.' }),
  item('rbi-minor', { ...ratesStory, headline: 'RBI repeats existing liquidity guidance', body: 'No change to the repo rate or CRR.', materialityScore: 41, sourceCount: 1, isBreaking: false }),
  item('coop-bank-rate', { ...ratesStory, headline: 'Small cooperative lender follows repo rate move', body: 'The lender passed on the change.', entities: ['Sample Cooperative Bank'] }),
  item('fab-subsidy', { headline: 'MeitY clears subsidy for a new chip fab', body: 'Tata Electronics is the applicant. Investment is phased over five years.', topics: ['semiconductors'], entities: ['MeitY', 'Tata Electronics'], materialityScore: 82, sourceCount: 3, sentiment: 'positive' }),
  item('fab-rumour', { headline: 'Rumour: second fab investment under discussion', body: 'Unnamed sources mention Tata Electronics.', topics: ['semiconductors'], entities: ['Tata Electronics'], materialityScore: 78, sourceCount: 2 }),
  item('guidance-cut', { headline: 'Sample Motors cuts full-year guidance', body: 'EBITDA missed estimates and shares fell.', topics: ['earnings'], entities: ['Sample Motors'], materialityScore: 88, sourceCount: 3, movePercent: -7.4, sentiment: 'negative' }),
  item('flat-earnings', { headline: 'Sample Cement earnings in line', body: 'EBITDA met estimates.', topics: ['earnings'], entities: ['Sample Cement'], materialityScore: 83, sourceCount: 3, movePercent: 0.4 }),
  item('metro-line', { source: 'toi', headline: 'City opens a new metro line', body: 'Services start on Monday.', topics: ['cities'], entities: ['Sample Metro'], materialityScore: 72, sourceCount: 2, sentiment: 'positive' }),
  item('yoga-class', { source: 'health', headline: 'New evening yoga class added for beginners', body: 'The class runs three times a week.', topics: ['yoga'], entities: ['Sample Studio'], materialityScore: 71, sourceCount: 2, sentiment: 'positive' }),
  item('race-date', { source: 'marathon', headline: 'Half marathon registration opens', body: 'Entries close in January. The route is unchanged.', topics: ['registration'], entities: ['Sample Half Marathon'], materialityScore: 76, sourceCount: 2, sentiment: 'positive' }),
];

/**
 * What the Step 2 engine must decide for each template and story. Written first,
 * by hand, from the template settings above.
 */
export const EXPECTED: Record<string, Record<string, 'send' | Stage>> = {
  'rbi-rates': {
    'rbi-cut': 'send', 'rbi-opinion': 'rules', 'rbi-minor': 'materiality', 'coop-bank-rate': 'entities',
    'fab-subsidy': 'scope', 'fab-rumour': 'scope', 'guidance-cut': 'scope', 'flat-earnings': 'scope', 'metro-line': 'scope', 'yoga-class': 'scope', 'race-date': 'scope',
  },
  'ai-capex': {
    'rbi-cut': 'scope', 'rbi-opinion': 'scope', 'rbi-minor': 'scope', 'coop-bank-rate': 'scope',
    'fab-subsidy': 'send', 'fab-rumour': 'rules', 'guidance-cut': 'scope', 'flat-earnings': 'scope', 'metro-line': 'scope', 'yoga-class': 'scope', 'race-date': 'scope',
  },
  // rbi-minor mentions "guidance", so it passes the rules and is stopped by materiality.
  'markets-earnings': {
    'rbi-cut': 'rules', 'rbi-opinion': 'rules', 'rbi-minor': 'materiality', 'coop-bank-rate': 'rules',
    'fab-subsidy': 'rules', 'fab-rumour': 'rules', 'guidance-cut': 'send', 'flat-earnings': 'materiality', 'metro-line': 'scope', 'yoga-class': 'scope', 'race-date': 'scope',
  },
};
