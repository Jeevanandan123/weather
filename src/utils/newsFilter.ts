import { NewsItem } from '../services/newsService';

const depressingKeywords = ['crisis','decline','loss','recession','conflict','war','downturn','shortage'];
const fearKeywords = ['fear','risk','threat','danger','attack','crime','pandemic','surge'];
const happyKeywords = ['win','success','growth','happiness','joy','celebrate','record','achievement'];

export function filterNewsByWeather(tempC: number, condition: string, items: NewsItem[]): NewsItem[] {
  let keywords: string[] = [];
  if (tempC <= 10) {
    keywords = depressingKeywords;
  } else if (tempC >= 28) {
    keywords = fearKeywords;
  } else {
    keywords = happyKeywords;
  }
  const lower = (s: string) => (s || '').toLowerCase();
  return items.filter(item => {
    const hay = `${lower(item.title)} ${lower(item.description)}`;
    return keywords.some(k => hay.includes(k));
  });
}


