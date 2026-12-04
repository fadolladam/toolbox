const MAX_BYTES = 4 * 1024 * 1024;

module.exports = async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end('Method not allowed');
  }
  const params = new URL(req.url, 'https://toolbox.invalid').searchParams;
  const hash = params.get('hash') || '';
  if (!/^[a-fA-F0-9]{40}$/.test(hash) || params.getAll('hash').length !== 1) {
    return res.status(400).end('A valid 40-character torrent hash is required');
  }
  try {
    const upstream = await fetch(`https://itorrents.org/torrent/${hash.toUpperCase()}.torrent`, {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    const type = upstream.headers.get('content-type') || '';
    if (!upstream.ok || !/^application\/(?:x-bittorrent|octet-stream)(?:;|$)/i.test(type) || !upstream.body) {
      return res.status(502).end('Torrent service returned an invalid response');
    }
    if (Number(upstream.headers.get('content-length')) > MAX_BYTES) {
      await upstream.body.cancel();
      return res.status(413).end('The torrent file exceeds the download limit');
    }
    const chunks = [];
    let size = 0;
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return res.status(413).end('The torrent file exceeds the download limit');
      }
      chunks.push(value);
    }
    const data = Buffer.concat(chunks);
    if (data[0] !== 100 || !data.includes(Buffer.from('4:info'))) {
      return res.status(502).end('Torrent service returned an invalid response');
    }
    res.setHeader('Content-Type', 'application/x-bittorrent');
    res.setHeader('Content-Disposition', `attachment; filename="${hash.toUpperCase()}.torrent"`);
    res.setHeader('Cache-Control', 'public, s-maxage=86400');
    return res.status(200).end(data);
  } catch {
    return res.status(502).end('Torrent service is temporarily unavailable');
  }
};
