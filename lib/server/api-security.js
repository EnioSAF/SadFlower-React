function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

const FEATURED_FILTER = 'filters[IsFeatured][$eq]';
const ALLOWED_PARAMETERS = new Set(['featured', FEATURED_FILTER, 'slug', 'locale', 'page', 'pageSize']);

function isBoundedInteger(value, max) {
  return /^\d{1,5}$/.test(value) && Number(value) >= 1 && Number(value) <= max;
}

function buildBlogQuery(input = {}) {
  for (const [key, value] of Object.entries(input)) {
    if (!ALLOWED_PARAMETERS.has(key)) throw badRequest('Unsupported query parameter');
    if (typeof value !== 'string') throw badRequest('Repeated or invalid query parameter');
  }

  const query = new URLSearchParams();
  if (input.featured !== undefined && input[FEATURED_FILTER] !== undefined) {
    throw badRequest('Duplicate featured parameter');
  }
  // Older tabs can still use the one historical filter understood by Articles.exe.
  const featured = input.featured ?? input[FEATURED_FILTER];
  if (featured !== undefined) {
    if (!['true', 'false'].includes(featured)) throw badRequest('Invalid featured parameter');
    query.set(FEATURED_FILTER, featured);
  }
  const { slug, locale, page, pageSize = '25' } = input;
  if (slug !== undefined) {
    if (!/^[a-z0-9-]{1,255}$/i.test(slug)) throw badRequest('Invalid slug parameter');
    query.set('filters[slug][$eq]', slug);
  }
  if ((page !== undefined && !isBoundedInteger(page, 10_000)) || !isBoundedInteger(pageSize, 50)) {
    throw badRequest('Invalid pagination parameter');
  }
  if (page !== undefined) query.set('pagination[page]', String(Number(page)));
  query.set('pagination[pageSize]', String(Number(pageSize)));
  if (locale !== undefined) {
    if (!/^[a-z]{2}(?:-[A-Z]{2})?$/.test(locale)) throw badRequest('Invalid locale parameter');
    query.set('locale', locale);
  }
  query.set('status', 'published');
  query.set('populate', 'Thumbnail,FeaturedImage,Icon');
  return query;
}

module.exports = { buildBlogQuery };
