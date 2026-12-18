const test = require('node:test');
const assert = require('node:assert/strict');

const { buildBlogQuery } = require('../../lib/server/api-security');

test('blog query rejects privileged or unknown Strapi parameters', () => {
  assert.throws(() => buildBlogQuery({ status: 'draft' }), /parameter/i);
  assert.throws(() => buildBlogQuery({ populate: 'deep' }), /parameter/i);
  assert.throws(() => buildBlogQuery({ 'filters[email][$contains]': '@' }), /parameter/i);
});

test('blog query builds bounded published-content requests', () => {
  assert.equal(
    buildBlogQuery({ featured: 'true', page: '2', pageSize: '10', locale: 'fr' }).toString(),
    'filters%5BIsFeatured%5D%5B%24eq%5D=true&pagination%5Bpage%5D=2&pagination%5BpageSize%5D=10&locale=fr&status=published&populate=Thumbnail%2CFeaturedImage%2CIcon',
  );
});
