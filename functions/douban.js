export async function onRequest(context) {
    const url = new URL(context.request.url);
    const type = url.searchParams.get('type') || 'movie';
    const tag = url.searchParams.get('tag') || '热门';
    const pageLimit = url.searchParams.get('limit') || '16';
    const pageStart = url.searchParams.get('start') || '0';

    const targetUrl = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(tag)}&sort=recommend&page_limit=${pageLimit}&page_start=${pageStart}`;

    try {
        const response = await fetch(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://movie.douban.com/'
            }
        });

        const data = await response.json();

        return new Response(JSON.stringify(data), {
            headers: {
                'Content-Type': 'application/json;charset=UTF-8',
                'Access-Control-Allow-Origin': '*'
            }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { 'Access-Control-Allow-Origin': '*' }
        });
    }
}
