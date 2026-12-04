// Keep TMDB credentials on the server; provider requests also have a deadline.
async function mediaFetch(input, options = {}) {
    if (typeof input === 'string' && input.startsWith('https://api.themoviedb.org/3/')) {
        const target = new URL(input);
        target.searchParams.delete('api_key');
        target.searchParams.set('path', target.pathname.slice(2));
        input = `/api/tmdb?${target.searchParams.toString()}`;
    }
    const response = await fetch(input, {
        ...options,
        signal: options.signal || AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`The media source returned HTTP ${response.status}.`);
    return response;
}
