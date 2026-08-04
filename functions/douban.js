// functions/douban.js - 结合 MoonTV 双接口优点的 Cloudflare Edge 函数

// 图片代理转换函数（解决 418 I'm a teapot 报错）
function proxyImage(url) {
    if (!url) return '';
    return `https://img.yunlan9898.eu.org/?url=${encodeURIComponent(url)}`;
}

export async function onRequest(context) {
    const url = new URL(context.request.url);
    const type = url.searchParams.get('type') || 'movie';
    const tag = url.searchParams.get('tag') || '热门';
    const pageLimit = url.searchParams.get('limit') || '16';
    const pageStart = url.searchParams.get('start') || '0';

    // 请求豆瓣官方 API
    const targetUrl = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(tag)}&sort=recommend&page_limit=${pageLimit}&page_start=${pageStart}`;

    try {
        const response = await fetch(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
                'Referer': 'https://movie.douban.com/',
                'Origin': 'https://movie.douban.com',
                'Accept': 'application/json, text/plain, */*'
            }
        });

        if (!response.ok) throw new Error(`HTTP 错误! 状态码: ${response.status}`);
        
        const data = await response.json();

        // 核心：在后端批量处理图片 URL，加上 MoonTV 的图片反代前缀
        if (data && Array.isArray(data.subjects)) {
            data.subjects = data.subjects.map(item => {
                const rawCover = item.cover || item.poster || '';
                return {
                    ...item,
                    cover: proxyImage(rawCover) // 替换为安全的图片代理地址
                };
            });
        }

        return new Response(JSON.stringify(data), {
            headers: {
                'Content-Type': 'application/json;charset=UTF-8',
                'Access-Control-Allow-Origin': '*'
            }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { 
                'Content-Type': 'application/json;charset=UTF-8',
                'Access-Control-Allow-Origin': '*' 
            }
        });
    }
}
