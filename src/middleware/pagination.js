function parsePagination(req) {
  const offset = Math.max(0, parseInt(req.query.offset) || 0);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 25));
  return { offset, limit };
}

function buildPage(total, offset, limit, baseUrl) {
  const page = { total, totalPages: Math.ceil(total / limit) };
  const links = {};

  if (offset + limit < total) {
    page.nextOffset = offset + limit;
    links.next = { href: `${baseUrl}?offset=${offset + limit}&limit=${limit}` };
  }
  if (offset > 0) {
    const prevOffset = Math.max(0, offset - limit);
    links.prev = { href: `${baseUrl}?offset=${prevOffset}&limit=${limit}` };
  }

  return { page, links };
}

module.exports = { parsePagination, buildPage };
