import { type APIRequestContext, expect, test } from '@playwright/test';

const productionOrigin = 'https://leather.io';

const canonicalLinkPattern = /<link\b(?=[^>]*\brel="canonical")[^>]*\bhref="([^"]*)"[^>]*>/gi;
const sitemapLocPattern = /<loc>([^<]*)<\/loc>/g;

function decodeEntities(value: string | undefined) {
  return value
    ?.replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function getCanonicalHrefs(html: string) {
  const [head] = html.split(/<\/head>/i);
  return Array.from(head?.matchAll(canonicalLinkPattern) ?? [], ([, href]) => decodeEntities(href));
}

async function getSitemapLocations(request: APIRequestContext) {
  const response = await request.get('/sitemap.xml', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const xml = await response.text();
  return Array.from(xml.matchAll(sitemapLocPattern), ([, loc]) => decodeEntities(loc)).filter(
    loc => loc !== undefined
  );
}

function toPath(location: string) {
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
}

async function getCanonicalResult(request: APIRequestContext, location: string, path: string) {
  const response = await request.get(path, { maxRedirects: 0 });
  return {
    location,
    origin: new URL(location).origin,
    status: response.status(),
    canonicals: getCanonicalHrefs(await response.text()),
  };
}

test.describe('Public page canonicals', () => {
  test('every sitemap page returns 200 with a single canonical for its location', async ({
    request,
  }) => {
    const locations = await getSitemapLocations(request);
    expect(locations.length).toBeGreaterThan(0);

    const results = await Promise.all(
      locations.map(location => getCanonicalResult(request, location, toPath(location)))
    );

    expect(results).toEqual(
      locations.map(location => ({
        location,
        origin: productionOrigin,
        status: 200,
        canonicals: [location],
      }))
    );
  });

  test('a changelog entry with a tracking query keeps its clean canonical', async ({ request }) => {
    const locations = await getSitemapLocations(request);
    const entryLocation =
      locations.find(location => new URL(location).pathname.startsWith('/changelog/')) ?? '';
    expect(entryLocation).toMatch(/^https:\/\/leather\.io\/changelog\/.+/);

    const result = await getCanonicalResult(
      request,
      entryLocation,
      `${new URL(entryLocation).pathname}?utm_source=chatgpt`
    );

    expect(result).toEqual({
      location: entryLocation,
      origin: productionOrigin,
      status: 200,
      canonicals: [entryLocation],
    });
  });

  test('an unknown changelog entry returns 404 without a canonical', async ({ request }) => {
    const response = await request.get('/changelog/no-such-release', { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(getCanonicalHrefs(await response.text())).toEqual([]);
  });
});
