// LibreTV - 豆瓣热门推荐 (全量重构修复版)
let defaultMovieTags = ['热门', '最新', '经典', '豆瓣高分', '冷门佳片', '华语', '欧美', '韩国', '日本', '动作', '喜剧', '爱情', '科幻', '悬疑', '恐怖', '治愈'];
let defaultTvTags = ['热门', '美剧', '英剧', '韩剧', '日剧', '国产剧', '港剧', '日本动画', '综艺', '纪录片'];
let movieTags = [...defaultMovieTags];
let tvTags = [...defaultTvTags];

let doubanMovieTvCurrentSwitch = 'movie';
let doubanCurrentTag = '热门';
let doubanPageStart = 0;
const doubanPageSize = 16;

function initDouban() {
    // 强制设置开启状态，防止被缓存卡住
    localStorage.setItem('doubanEnabled', 'true');
    
    const doubanToggle = document.getElementById('doubanToggle');
    if (doubanToggle) {
        doubanToggle.checked = true;
        const toggleBg = doubanToggle.nextElementSibling;
        const toggleDot = toggleBg ? toggleBg.nextElementSibling : null;
        if (toggleBg) toggleBg.classList.add('bg-pink-600');
        if (toggleDot) toggleDot.classList.add('translate-x-6');
        
        doubanToggle.addEventListener('change', function(e) {
            const isChecked = e.target.checked;
            localStorage.setItem('doubanEnabled', isChecked);
            if (isChecked) {
                if (toggleBg) toggleBg.classList.add('bg-pink-600');
                if (toggleDot) toggleDot.classList.add('translate-x-6');
            } else {
                if (toggleBg) toggleBg.classList.remove('bg-pink-600');
                if (toggleDot) toggleDot.classList.remove('translate-x-6');
            }
            updateDoubanVisibility();
        });
    }
    
    renderDoubanMovieTvSwitch();
    renderDoubanTags();
    setupDoubanRefreshBtn();
    updateDoubanVisibility();
}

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

function renderRecommend(tag, pageLimit, pageStart) {
    const container = document.getElementById("douban-results");
    if (!container) return;
    
    container.innerHTML = `<div class="col-span-full text-center py-12"><div class="inline-block w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div><div class="text-pink-500 mt-2">正在获取豆瓣资源...</div></div>`;
    
    const target = `https://movie.douban.com/j/search_subjects?type=${doubanMovieTvCurrentSwitch}&tag=${encodeURIComponent(tag)}&sort=recommend&page_limit=${pageLimit}&page_start=${pageStart}`;
    
    fetchDoubanData(target).then(data => {
        renderDoubanCards(data, container);
    }).catch(error => {
        console.error("获取豆瓣数据失败：", error);
        container.innerHTML = `<div class="col-span-full text-center py-8 text-red-400">❌ 数据加载失败，请刷新或检查网络</div>`;
    });
}

async function fetchDoubanData(url) {
    const proxyPrefix = 'https://api.allorigins.win/raw?url=';
    const response = await fetch(proxyPrefix + encodeURIComponent(url));
    if (!response.ok) throw new Error('Network response was not ok');
    return await response.json();
}

// 💥 强制图片代理渲染逻辑
function renderDoubanCards(data, container) {
    container.innerHTML = "";
    if (!data || !data.subjects || data.subjects.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-8 text-gray-400">❌ 暂无相关视频</div>`;
        return;
    }
    
    const fragment = document.createDocumentFragment();
    // 你的 Cloudflare Worker 图片防盗链代理域名
    const WORKER_BASE = "https://img.yunlan9898.eu.org/"; 

    data.subjects.forEach(item => {
        const card = document.createElement("div");
        card.className = "bg-[#111] hover:bg-[#222] transition-all duration-300 rounded-lg overflow-hidden flex flex-col transform hover:scale-105 shadow-md hover:shadow-lg";
        
        const safeTitle = (item.title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const safeRate = item.rate || "暂无";
        
        let rawUrl = item.cover || '';
        if (rawUrl.includes('http')) {
            const lastHttpIndex = rawUrl.lastIndexOf('http');
            if (lastHttpIndex > 0) {
                rawUrl = decodeURIComponent(rawUrl.substring(lastHttpIndex));
            }
        }

        // 拼接 Worker 代理
        const finalImgUrl = WORKER_BASE + rawUrl;

        card.innerHTML = `
            <div class="relative w-full aspect-[2/3] overflow-hidden cursor-pointer" onclick="fillAndSearch('${safeTitle}')">
                <img src="${finalImgUrl}" alt="${safeTitle}" class="w-full h-full object-cover" loading="lazy">
                <div class="absolute inset-0 bg-gradient-to-t from-black to-transparent opacity-60"></div>
                <div class="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded-sm"><span class="text-yellow-400">★</span> ${safeRate}</div>
            </div>
            <div class="p-2 text-center bg-[#111]">
                <button onclick="fillAndSearch('${safeTitle}')" class="text-sm font-medium text-white truncate w-full hover:text-pink-400 transition">${safeTitle}</button>
            </div>
        `;
        fragment.appendChild(card);
    });
    
    container.appendChild(fragment);
}

function fillAndSearch(title) {
    const input = document.getElementById('searchInput');
    if (input) {
        input.value = title;
        const searchBtn = document.getElementById('searchBtn') || document.querySelector('button[onclick*="search"]');
        if (searchBtn) searchBtn.click();
    }
}

// 页面加载完成后自动触发
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDouban);
} else {
    initDouban();
}
