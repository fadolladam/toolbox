const test = require('node:test');
const assert = require('node:assert/strict');
const tmdb = require('../api/tmdb');
const torrent = require('../api/torrent');

function response() {
  return { code: 200, headers: {}, setHeader(k,v) { this.headers[k] = v; }, status(code) { this.code=code;return this; }, json(body) { this.body=body; }, end(body) { this.body=body; } };
}

test('TMDB rejects arbitrary paths, credential injection, invalid pages and methods', async () => {
  for (const url of ['/api/tmdb?path=https://example.com','/api/tmdb?path=/account','/api/tmdb?path=/movie/popular&api_key=bad','/api/tmdb?path=/movie/popular&page=0','/api/tmdb?path=/movie/popular&path=/tv/popular']) {
    const res=response(); await tmdb({method:'GET',url},res); assert.equal(res.code,400);
  }
  const res=response(); await tmdb({method:'POST',url:'/api/tmdb?path=/movie/popular'},res);assert.equal(res.code,405);
});

test('TMDB only calls its fixed upstream, adds the server credential and caches results', async t => {
  const oldFetch=global.fetch,oldKey=process.env.TMDB_API_KEY;
  t.after(()=>{global.fetch=oldFetch;if(oldKey===undefined)delete process.env.TMDB_API_KEY;else process.env.TMDB_API_KEY=oldKey;});
  process.env.TMDB_API_KEY='test-credential';
  global.fetch=async (target,options)=>{
    assert.equal(target.hostname,'api.themoviedb.org');assert.equal(target.pathname,'/3/search/tv');assert.equal(target.searchParams.get('api_key'),'test-credential');assert.equal(target.searchParams.get('query'),'Test title');assert.equal(options.redirect,'error');
    return {ok:true,json:async()=>({results:[]})};
  };
  const res=response();await tmdb({method:'GET',url:'/api/tmdb?path=/search/tv&query=Test%20title'},res);
  assert.equal(res.code,200);assert.deepEqual(res.body,{results:[]});assert.match(res.headers['Cache-Control'],/s-maxage/);
});

test('TMDB upstream failures do not expose credentials or internal errors', async t => {
  const oldFetch=global.fetch,oldKey=process.env.TMDB_API_KEY;
  t.after(()=>{global.fetch=oldFetch;if(oldKey===undefined)delete process.env.TMDB_API_KEY;else process.env.TMDB_API_KEY=oldKey;});
  process.env.TMDB_API_KEY='test-credential';global.fetch=async()=>{throw new Error('private upstream URL');};
  const res=response();await tmdb({method:'GET',url:'/api/tmdb?path=/movie/popular'},res);assert.equal(res.code,502);assert.doesNotMatch(JSON.stringify(res.body),/test-credential|private/);
});

test('torrent proxy rejects URLs and malformed hashes', async () => {
  for(const hash of ['https://example.com','a'.repeat(39),'z'.repeat(40)]){
    const res=response();await torrent({method:'GET',url:'/api/torrent?hash='+encodeURIComponent(hash)},res);assert.equal(res.code,400);
  }
});

test('torrent proxy validates the fixed-host response and returns a safe filename', async t => {
  const oldFetch=global.fetch;t.after(()=>global.fetch=oldFetch);
  global.fetch=async(target,options)=>{
    assert.equal(new URL(target).hostname,'itorrents.org');assert.equal(options.redirect,'error');
    return new Response('d4:infod4:name4:testee',{headers:{'content-type':'application/x-bittorrent'}});
  };
  const res=response();await torrent({method:'GET',url:'/api/torrent?hash='+'a'.repeat(40)},res);
  assert.equal(res.code,200);assert.equal(res.headers['Content-Type'],'application/x-bittorrent');assert.match(res.headers['Content-Disposition'],/A{40}\.torrent/);
});

test('torrent proxy rejects HTML masquerading as a download and oversized bodies', async t => {
  const oldFetch=global.fetch;t.after(()=>global.fetch=oldFetch);
  global.fetch=async()=>new Response('<html>unavailable</html>',{headers:{'content-type':'application/x-bittorrent'}});
  const invalid=response();await torrent({method:'GET',url:'/api/torrent?hash='+'b'.repeat(40)},invalid);assert.equal(invalid.code,502);
  global.fetch=async()=>new Response('large',{headers:{'content-type':'application/octet-stream','content-length':String(5*1024*1024)}});
  const large=response();await torrent({method:'GET',url:'/api/torrent?hash='+'c'.repeat(40)},large);assert.equal(large.code,413);
});
