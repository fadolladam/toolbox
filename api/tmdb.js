const allowedPath = /^\/(?:movie\/(?:popular|now_playing)|tv\/(?:popular|top_rated|on_the_air|\d+(?:\/external_ids)?)|find\/tt\d{7,12}|search\/tv)$/;

module.exports = async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const incoming = new URL(req.url, 'https://toolbox.invalid');
  const path = incoming.searchParams.get('path') || '';
  if (!allowedPath.test(path) || incoming.searchParams.getAll('path').length !== 1) {
    return res.status(400).json({ error: 'Unsupported media request.' });
  }
  const target = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [name, value] of incoming.searchParams) {
    if (name === 'path') continue;
    if (!['language', 'page', 'external_source', 'query'].includes(name) || value.length > 200) {
      return res.status(400).json({ error: 'Invalid media parameters.' });
    }
    if (name === 'page' && (!/^\d{1,3}$/.test(value) || Number(value) < 1 || Number(value) > 500)) {
      return res.status(400).json({ error: 'Invalid page.' });
    }
    if (name === 'external_source' && value !== 'imdb_id') {
      return res.status(400).json({ error: 'Unsupported external source.' });
    }
    target.searchParams.set(name, value);
  }
  if (!process.env.TMDB_API_KEY) return res.status(503).json({ error: 'Movie discovery is not configured.' });
  target.searchParams.set('api_key', process.env.TMDB_API_KEY);
  try {
    const upstream = await fetch(target, { signal: AbortSignal.timeout(12000), redirect: 'error' });
    if (!upstream.ok) return res.status(502).json({ error: 'The movie source is temporarily unavailable.' });
    const data = await upstream.json();
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: 'The movie source could not be reached. Please try again.' });
  }
};
