import { describe, expect, it } from 'vitest';
import {
  encodeResultCode,
  midpoint,
  pairCompatibility,
  parsePeopleCompareUrl,
  parseResultCode,
  parseResultLink,
  personInitials,
  peopleCompareUrl,
  religionPreference,
  RESULT_URL_KEYS,
  type PersonResult
} from './peopleCompare';
import { parseReligionList } from './religion';

const QUERY = 'est=65&rep=32.5&pod=10&imi=90&dip=50&int=0&eco=100&con=44&com=12&rel=70&mor=33&tec=51&eur=40';
const VALUES = [65, 32.5, 10, 90, 50, 0, 100, 44, 12, 70, 33, 51, 40];
const EXAMPLE_QUERY =
  'est=36.3&rep=75.8&pod=60.5&imi=78.8&dip=38.8&int=46.8&eco=54.3&con=42.3&com=66.8&rel=95.5&mor=25&tec=43.8&eur=61.2';
const EXAMPLE_VALUES = [36.3, 75.8, 60.5, 78.8, 38.8, 46.8, 54.3, 42.3, 66.8, 95.5, 25, 43.8, 61.2];
const EXAMPLE_CODE = '363758605788388468543423668955250438612';

describe('parseResultLink', () => {
  it.each([
    ['URL completa', `https://12axes.vercel.app/results?${QUERY}`],
    ['URL em inglês', `https://12axes.vercel.app/en/results?${QUERY}&lang=en`],
    ['só o caminho', `/results?${QUERY}`],
    ['só a query com ?', `?${QUERY}`],
    ['só os parâmetros', QUERY],
    ['com espaços e quebra de linha', `  \n${QUERY}\n `],
    ['com âncora', `https://x.com/results?${QUERY}#comparar`],
    ['com &amp;', `/results?${QUERY.replace(/&/g, '&amp;')}`],
    ['em outra ordem e caixa', `/results?${[...QUERY.split('&')].reverse().join('&').toUpperCase()}`],
    ['com chave desconhecida', `/results?utm_source=zap&${QUERY}&foo=bar`]
  ])('aceita %s', (_, raw) => {
    const parsed = parseResultLink(raw);
    expect(parsed).toEqual({ ok: true, values: VALUES, religion: null });
  });

  it('lê a religião e ignora valor desconhecido', () => {
    expect(parseResultLink(`${QUERY}&religion=catholic`)).toMatchObject({ ok: true, religion: 'catholic' });
    expect(parseResultLink(`${QUERY}&religion=pastafarian`)).toMatchObject({ ok: true, religion: null });
  });

  it('aceita vírgula decimal', () => {
    expect(parseResultLink(QUERY.replace('32.5', '32,5'))).toMatchObject({ ok: true, values: VALUES });
  });

  it('aceita o link curto do cartão (/r?v=...)', () => {
    const short = 'v=65-32.5-10-90-50-0-100-44-12-70-33-51-40';
    expect(parseResultLink(`https://12axes.vercel.app/r?${short}`)).toEqual({ ok: true, values: VALUES, religion: null });
    expect(parseResultLink(`/r?${short}&r=c&l=en`)).toMatchObject({ ok: true, values: VALUES, religion: 'catholic' });
  });

  it('aceita o code compact 39 chiffres', () => {
    expect(encodeResultCode(EXAMPLE_VALUES)).toBe(EXAMPLE_CODE);
    expect(parseResultCode(EXAMPLE_CODE)).toEqual(EXAMPLE_VALUES);
    expect(parseResultLink(EXAMPLE_CODE)).toEqual({ ok: true, values: EXAMPLE_VALUES, religion: null });
    expect(parseResultLink(`  ${EXAMPLE_CODE.slice(0, 12)} ${EXAMPLE_CODE.slice(12)}  `)).toEqual({
      ok: true,
      values: EXAMPLE_VALUES,
      religion: null
    });
    expect(parseResultLink(`?code=${EXAMPLE_CODE}`)).toEqual({ ok: true, values: EXAMPLE_VALUES, religion: null });
    expect(parseResultLink(`https://x.com/results?${EXAMPLE_QUERY}`)).toMatchObject({ ok: true, values: EXAMPLE_VALUES });
  });

  it('100 % dans le code devient 99.9 (3 chiffres)', () => {
    const coded = encodeResultCode(VALUES);
    expect(coded).toHaveLength(39);
    expect(parseResultCode(coded)?.[6]).toBe(99.9);
  });

  it('lit les anciens liens à 12 axes en plaçant l’axe Europe au centre', () => {
    const legacyQuery = QUERY.replace('&eur=40', '');
    const legacyValues = [...VALUES.slice(0, 12), 50];
    expect(parseResultLink(`/results?${legacyQuery}`)).toEqual({ ok: true, values: legacyValues, religion: null });
    expect(parseResultLink('/r?v=65-32.5-10-90-50-0-100-44-12-70-33-51')).toMatchObject({ ok: true, values: legacyValues });
    expect(parseResultCode(EXAMPLE_CODE.slice(0, 36))).toEqual([...EXAMPLE_VALUES.slice(0, 12), 50]);
    expect(parsePeopleCompareUrl(`?a=${legacyValues.slice(0, 12).join(',')}&b=${VALUES.join(',')}`, ['A', 'B'])?.people[0].values)
      .toEqual(legacyValues);
  });

  it('link curto incompleto é inválido', () => {
    expect(parseResultLink('/r?v=65-32')).toMatchObject({ ok: false, problem: { kind: 'invalid' } });
  });

  it('vazio', () => {
    expect(parseResultLink('   ')).toEqual({ ok: false, problem: { kind: 'empty' } });
  });

  it('diz quais eixos faltam', () => {
    const parsed = parseResultLink('/results?est=65&rep=32');
    expect(parsed).toEqual({ ok: false, problem: { kind: 'missing', keys: RESULT_URL_KEYS.slice(2) } });
  });

  it('rejeita valor fora de 0 a 100 ou não numérico', () => {
    expect(parseResultLink(QUERY.replace('est=65', 'est=101'))).toEqual({ ok: false, problem: { kind: 'invalid', keys: ['est'] } });
    expect(parseResultLink(QUERY.replace('rep=32.5', 'rep=abc'))).toEqual({ ok: false, problem: { kind: 'invalid', keys: ['rep'] } });
    expect(parseResultLink(QUERY.replace('pod=10', 'pod=-1'))).toEqual({ ok: false, problem: { kind: 'invalid', keys: ['pod'] } });
  });
});

describe('link da comparação entre pessoas', () => {
  const link = {
    names: ['Você', 'Maria & João'] as [string, string],
    people: [
      { values: VALUES, religion: null },
      { values: VALUES.map((value) => 100 - value), religion: 'islam' as const }
    ] as const
  };

  it('vai e volta', () => {
    const url = peopleCompareUrl({ names: link.names, people: [link.people[0], link.people[1]] });
    expect(url.startsWith('/compare/people?')).toBe(true);
    const back = parsePeopleCompareUrl(url.slice(url.indexOf('?')), ['A', 'B']);
    expect(back?.names).toEqual(link.names);
    expect(back?.people[0]).toEqual({ values: VALUES, religion: null });
    expect(back?.people[1].religion).toBe('islam');
    expect(back?.people[1].values[0]).toBe(35);
  });

  it('usa os nomes de reserva e recusa vetores incompletos', () => {
    const vector = VALUES.join(',');
    expect(parsePeopleCompareUrl(`?a=${vector}&b=${vector}`, ['Você', 'Outra pessoa'])?.names).toEqual(['Você', 'Outra pessoa']);
    expect(parsePeopleCompareUrl(`?a=${vector}&b=1,2,3`, ['A', 'B'])).toBeNull();
    expect(parsePeopleCompareUrl(`?a=${vector}`, ['A', 'B'])).toBeNull();
  });

  it('aceita jusqu’à 4 personnes (a–d)', () => {
    const vector = VALUES.join(',');
    const url = peopleCompareUrl({
      names: ['Vous', 'Jean', 'Marie', 'Paul'],
      people: [
        { values: VALUES, religion: null },
        { values: VALUES, religion: null },
        { values: VALUES, religion: 'catholic' },
        { values: VALUES, religion: null }
      ]
    });
    const params = new URLSearchParams(url.split('?')[1]);
    expect(params.get('cn')).toBe('Marie');
    expect(params.get('c')).toBe(vector);
    expect(params.get('rc')).toBe('catholic');
    expect(params.get('dn')).toBe('Paul');
    const back = parsePeopleCompareUrl(`?${params}`, ['Vous', 'Autre']);
    expect(back?.names).toEqual(['Vous', 'Jean', 'Marie', 'Paul']);
    expect(back?.people).toHaveLength(4);
    expect(back?.people[2].religion).toBe('catholic');
    expect(parsePeopleCompareUrl(`?a=${vector}&b=${vector}&c=${vector}`, ['Vous', 'Autre'])?.people).toHaveLength(3);
  });
});

describe('pairCompatibility', () => {
  const other = [10, 90, 33, 47, 52, 80, 5, 61, 99, 20, 45, 70];

  it('vetores iguais dão 100', () => {
    expect(pairCompatibility(VALUES, VALUES)).toBe(100);
  });

  // Valores de referência calculados por ProfileMatchScorer.compatibility no backend.
  it('bate com a fórmula do backend', () => {
    // Valeurs de référence calculées sur les 12 axes historiques.
    const legacy = VALUES.slice(0, 12);
    expect(pairCompatibility(legacy, other)).toBe(42.7);
    expect(pairCompatibility(legacy, legacy.map((value) => 100 - value))).toBe(36.4);
  });

  it('é simétrica e fica entre 0 e 100', () => {
    const forward = pairCompatibility(VALUES, other);
    expect(forward).toBe(pairCompatibility(other, VALUES));
    expect(forward).toBeGreaterThanOrEqual(0);
    expect(forward).toBeLessThanOrEqual(100);
  });

  it('o ponto médio fica entre os dois', () => {
    expect(midpoint([0, 100], [100, 100])).toEqual([50, 100]);
  });
});

describe('personInitials', () => {
  it('uma inicial para um nome e duas para dois ou mais', () => {
    expect(personInitials('enzo')).toBe('E');
    expect(personInitials('enzo xavier')).toBe('EX');
    expect(personInitials('  maria  da   silva ')).toBe('MD');
    expect(personInitials('élio')).toBe('É');
    expect(personInitials('   ')).toBe('?');
  });
});

describe('religiões na comparação entre pessoas', () => {
  const people = [
    { values: VALUES, religion: null },
    { values: VALUES, religion: 'catholic' as const, religionFilter: 'catholic,protestant' }
  ] as [PersonResult, PersonResult];

  it('o link leva todas as religiões do perfil e a leitura devolve a primeira e a lista', () => {
    const url = peopleCompareUrl({ names: ['Você', 'Jair'], people });
    expect(new URLSearchParams(url.split('?')[1]).get('rb')).toBe('catholic,protestant');
    const parsed = parsePeopleCompareUrl(url.split('?')[1], ['Você', 'Outra']);
    expect(parsed?.people[1]).toMatchObject({ religion: 'catholic', religionFilter: 'catholic,protestant' });
    expect(parsed?.people[0]).toEqual({ values: VALUES, religion: null });
  });

  it('uma só religião vai sem lista, e valores inválidos são ignorados', () => {
    const one = peopleCompareUrl({ names: ['Você', 'José'], people: [people[0], { values: VALUES, religion: 'catholic' }] });
    expect(new URLSearchParams(one.split('?')[1]).get('rb')).toBe('catholic');
    expect(parseReligionList('protestant, xyz,catholic,catholic')).toEqual(['catholic', 'protestant']);
    expect(religionPreference(people[1])).toBe('catholic,protestant');
    expect(religionPreference(people[0])).toBeNull();
  });
});
