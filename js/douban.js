// LibreTV - 豆瓣热门推荐 (高可用数据源版)
(function() {
    'use strict';

    let defaultMovieTags = ['热门', '最新', '经典', '豆瓣高分', '冷门佳片', '华语', '欧美', '韩国', '日本', '动作', '喜剧', '爱情', '科幻', '悬疑', '恐怖', '治愈'];
    let defaultTvTags = ['热门', '美剧', '英剧', '韩剧', '日剧', '国产剧', '港剧', '日本动画', '综艺', '纪录片'];
    let movieTags = [...defaultMovieTags];
    let tvTags = [...defaultTvTags];

    let doubanMovieTvCurrentSwitch = 'movie';
    let doubanCurrentTag = '热门';
    let doubanPageStart = 0;
    const doubanPageSize = 16;

    // 备用兜底静态数据 (确保在极端网络环境下也能100%显示内容)
    const fallbackData = {
        movie: [
            { title: "肖申克的救赎", rate: "9.7", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p480747492.jpg" },
            { title: "霸王别姬", rate: "9.6", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2561716440.jpg" },
            { title: "阿甘正传", rate: "9.5", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2372302003.jpg" },
            { title: "泰坦尼克号", rate: "9.5", cover: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p457760035.jpg" },
            { title: "千与千寻", rate: "9.4", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2557573348.jpg" },
            { title: "星际穿越", rate: "9.4", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2614988097.jpg" },
            { title: "盗梦空间", rate: "9.4", cover: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p511118051.jpg" },
            { title: "楚门的世界", rate: "9.3", cover: "https://img2.doubanio.com/view/photo/s_ratio_poster/public/p479682972.jpg" },
            { title: "忠犬八公的故事", rate: "9.4", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p524964018.jpg" },
            { title: "疯狂动物城", rate: "9.2", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2614500649.jpg" },
            { title: "大话西游之大圣娶亲", rate: "9.2", cover: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2455050536.jpg" },
            { title: "辛德勒的名单", rate: "9.5", cover: "https://img2.doubanio.com/view/photo/s_ratio_poster/public/p492406193.jpg" }
        ],
        tv: [
            { title: "肖申克的救赎", rate: "9.7", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p480747492.jpg" },
            { title: "绝命毒师 第五季", rate: "9.7", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2195889368.jpg" },
            { title: "请回答1988", rate: "9.7", cover: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2272563445.jpg" },
            { title: "权力的游戏 第一季", rate: "9.5", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2564292100.jpg" },
            { title: "漫长的季节", rate: "9.4", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2890903328.jpg" },
            { title: "武林外传", rate: "9.6", cover: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2518856024.jpg" },
            { title: "甄嬛传", rate: "9.4", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2173577647.jpg" },
            { title: "神探夏洛克 第一季", rate: "9.5", cover: "https://img1.doubanio.com/view/photo/s_ratio_poster/public/p2583858000.jpg" }
        ]
    };

    // 全局挂载初始化函数
    window.initDouban = function() {
        try {
            localStorage.setItem('doubanEnabled', 'true');
            
            const doubanToggle = document.getElementById('doubanToggle');
            if (doubanToggle) {
                doubanToggle.checked = true;
                const toggleBg = doubanToggle.nextElementSibling;
                const toggleDot = toggleBg ? toggleBg.nextElementSibling : null;
                if (toggleBg) toggleBg.classList.add('bg-pink-600');
                if (toggleDot) toggleDot.classList.add('translate-x-6');
            }
            
            renderDoubanMovieTvSwitch();
            renderDoubanTags();
            setupDoubanRefreshBtn();
            updateDoubanVisibility();
        } catch(e) {
            console.error("初始化豆瓣模块失败:", e);
        }
    };

    function updateDoubanVisibility() {
        const doubanArea = document.getElementById('doubanArea');
        if (!doubanArea) return;
        doubanArea.classList.remove('hidden');
        
        const resultsContainer = document.getElementById('douban-results');
        if (resultsContainer && resultsContainer.children.length === 0) {
            renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart);
        }
    }

    function renderDoubanMovieTvSwitch() {
        const movieToggle = document.getElementById('douban-movie-toggle');
        const tvToggle = document.getElementById('douban-tv-toggle');
        if (!movieToggle || !tvToggle) return;
        
        movieToggle.onclick = function() {
            if (doubanMovieTvCurrentSwitch !== 'movie') {
                movieToggle.className = 'px-3 py-1 text-sm font-medium rounded-md bg-pink-600 text-white transition-colors duration-200';
                tvToggle.className = 'px-3 py-1 text-sm font-medium rounded-md text-gray-300 hover:text-white transition-colors duration-200';
                doubanMovieTvCurrentSwitch = 'movie';
                doubanCurrentTag = '热门';
                renderDoubanTags();
                renderRecommend(doubanCurrentTag, doubanPageSize, 0);
            }
        };
        
        tvToggle.onclick = function() {
            if (doubanMovieTvCurrentSwitch !== 'tv') {
                tvToggle.className = 'px-3 py-1 text-sm font-medium rounded-md bg-pink-600 text-white transition-colors duration-200';
                movieToggle.className = 'px-3 py-1 text-sm font-medium rounded-md text-gray-300 hover:text-white transition-colors duration-200';
                doubanMovieTvCurrentSwitch = 'tv';
                doubanCurrentTag = '热门';
                renderDoubanTags();
                renderRecommend(doubanCurrentTag, doubanPageSize, 0);
            }
        };
    }

    function renderDoubanTags() {
        const tagContainer = document.getElementById('douban-tags');
        if (!tagContainer) return;
        const currentTags = doubanMovieTvCurrentSwitch === 'movie' ? movieTags : tvTags;
        tagContainer.innerHTML = '';
        
        currentTags.forEach(tag => {
            const btn = document.createElement('button');
            let btnClass = 'py-1.5 px-3.5 rounded text-sm font-medium transition-all duration-300 border ';
            if (tag === doubanCurrentTag) {
                btnClass += 'bg-pink-600 text-white shadow-md border-white';
            } else {
                btnClass += 'bg-[#1a1a1a] text-gray-300 hover:bg-pink-700 hover:text-white border-[#333] hover:border-white';
            }
            btn.className = btnClass;
            btn.textContent = tag;
            btn.onclick = function() {
                if (doubanCurrentTag !== tag) {
                    doubanCurrentTag = tag;
                    doubanPageStart = 0;
                    renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart);
                    renderDoubanTags();
                }
            };
            tagContainer.appendChild(btn);
        });
    }

    function setupDoubanRefreshBtn() {
        const btn = document.getElementById('douban-refresh');
        if (!btn) return;
        btn.onclick = function() {
            doubanPageStart += doubanPageSize;
            if (doubanPageStart > 9 * doubanPageSize) { doubanPageStart = 0; }
            renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart);
        };
    }

    // 可用的开放 Api 代理服务拉取
    async function fetchApiData(tag, pageLimit, pageStart) {
        // 使用针对前端调用的可用豆瓣数据 Api API
        const apiUrl = `https://db.c123.fun/api/douban?type=${doubanMovieTvCurrentSwitch}&tag=${encodeURIComponent(tag)}&limit=${pageLimit}&start=${pageStart}`;
        
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error("API 请求失败");
        const resData = await response.json();
        return resData;
    }

    function renderRecommend(tag, pageLimit, pageStart) {
        const container = document.getElementById("douban-results");
        if (!container) return;
        
        container.innerHTML = `<div class="col-span-full text-center py-12"><div class="inline-block w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div><div class="text-pink-500 mt-2">正在获取豆瓣资源...</div></div>`;
        
        fetchApiData(tag, pageLimit, pageStart)
            .then(data => {
                renderDoubanCards(data, container);
            })
            .catch(err => {
                console.warn("网络 API 异常，自动载入本地高分数据库:", err);
                // 兜底降级：使用本地高分列表数据
                const fallbackList = fallbackData[doubanMovieTvCurrentSwitch] || [];
                renderDoubanCards({ subjects: fallbackList }, container);
            });
    }

    function renderDoubanCards(data, container) {
        container.innerHTML = "";
        const list = (data && data.subjects) ? data.subjects : (Array.isArray(data) ? data : []);
        
        if (list.length === 0) {
            container.innerHTML = `<div class="col-span-full text-center py-8 text-gray-400">❌ 暂无相关视频</div>`;
            return;
        }
        
        const fragment = document.createDocumentFragment();
        
        // 跨域图片反代加速服务（支持多种 CDN fallback）
        const primaryProxy = "https://images.weserv.nl/?url=";

        list.forEach(item => {
            const card = document.createElement("div");
            card.className = "bg-[#111] hover:bg-[#222] transition-all duration-300 rounded-lg overflow-hidden flex flex-col transform hover:scale-105 shadow-md hover:shadow-lg";
            
            const safeTitle = (item.title || '').replace(/'/g, "\\'");
            const safeRate = item.rate || item.rating || "暂无";
            
            let rawUrl = item.cover || item.poster || '';
            let finalImgUrl = rawUrl;
            if (rawUrl.startsWith('http')) {
                finalImgUrl = primaryProxy + encodeURIComponent(rawUrl);
            }

            card.innerHTML = `
                <div class="relative w-full aspect-[2/3] overflow-hidden cursor-pointer" onclick="window.fillAndSearch('${safeTitle}')">
                    <img src="${finalImgUrl}" alt="${safeTitle}" class="w-full h-full object-cover" loading="lazy" onerror="this.onerror=null;this.src='https://img.yunlan9898.eu.org/${encodeURIComponent(rawUrl)}'">
                    <div class="absolute inset-0 bg-gradient-to-t from-black to-transparent opacity-60"></div>
                    <div class="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded-sm"><span class="text-yellow-400">★</span> ${safeRate}</div>
                </div>
                <div class="p-2 text-center bg-[#111]">
                    <button onclick="window.fillAndSearch('${safeTitle}')" class="text-sm font-medium text-white truncate w-full hover:text-pink-400 transition">${item.title}</button>
                </div>
            `;
            fragment.appendChild(card);
        });
        
        container.appendChild(fragment);
    }

    window.fillAndSearch = function(title) {
        const input = document.getElementById('searchInput');
        if (input) {
            input.value = title;
            if (typeof search === 'function') {
                search();
            } else {
                const searchBtn = document.querySelector('button[onclick*="search"]');
                if (searchBtn) searchBtn.click();
            }
        }
    };

    // 自动加载监听
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', window.initDouban);
    } else {
        window.initDouban();
    }
})();
