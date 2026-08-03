// 豆瓣热门电影电视剧推荐功能 - 对接 img.yunlan9898.eu.org 最终版
let defaultMovieTags = ['热门', '最新', '经典', '豆瓣高分', '冷门佳片', '华语', '欧美', '韩国', '日本', '动作', '喜剧', '爱情', '科幻', '悬疑', '恐怖', '治愈'];
let defaultTvTags = ['热门', '美剧', '英剧', '韩剧', '日剧', '国产剧', '港剧', '日本动画', '综艺', '纪录片'];
let movieTags = [];
let tvTags = [];
function loadUserTags() {
    try {
        const savedMovieTags = localStorage.getItem('userMovieTags');
        const savedTvTags = localStorage.getItem('userTvTags');
        if (savedMovieTags) { movieTags = JSON.parse(savedMovieTags); } else { movieTags = [...defaultMovieTags]; }
        if (savedTvTags) { tvTags = JSON.parse(savedTvTags); } else { tvTags = [...defaultTvTags]; }
    } catch (e) {
        console.error('加载标签失败：', e);
        movieTags = [...defaultMovieTags];
        tvTags = [...defaultTvTags];
    }
}
function saveUserTags() {
    try {
        localStorage.setItem('userMovieTags', JSON.stringify(movieTags));
        localStorage.setItem('userTvTags', JSON.stringify(tvTags));
    } catch (e) {
        console.error('保存标签失败：', e);
        showToast('保存标签失败', 'error');
    }
}
let doubanMovieTvCurrentSwitch = 'movie';
let doubanCurrentTag = '热门';
let doubanPageStart = 0;
const doubanPageSize = 16;
function initDouban() {
    const doubanToggle = document.getElementById('doubanToggle');
    if (doubanToggle) {
        const isEnabled = localStorage.getItem('doubanEnabled') === 'true';
        doubanToggle.checked = isEnabled;
        const toggleBg = doubanToggle.nextElementSibling;
        const toggleDot = toggleBg.nextElementSibling;
        if (isEnabled) { toggleBg.classList.add('bg-pink-600'); toggleDot.classList.add('translate-x-6'); }
        doubanToggle.addEventListener('change', function(e) {
            const isChecked = e.target.checked;
            localStorage.setItem('doubanEnabled', isChecked);
            if (isChecked) { toggleBg.classList.add('bg-pink-600'); toggleDot.classList.add('translate-x-6'); } else { toggleBg.classList.remove('bg-pink-600'); toggleDot.classList.remove('translate-x-6'); }
            updateDoubanVisibility();
        });
        updateDoubanVisibility();
        window.scrollTo(0, 0);
    }
    loadUserTags();
    renderDoubanMovieTvSwitch();
    renderDoubanTags();
    setupDoubanRefreshBtn();
    if (localStorage.getItem('doubanEnabled') === 'true') { renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart); }
}
function updateDoubanVisibility() {
    const doubanArea = document.getElementById('doubanArea');
    if (!doubanArea) return;
    const isEnabled = localStorage.getItem('doubanEnabled') === 'true';
    const isSearching = document.getElementById('resultsArea') && !document.getElementById('resultsArea').classList.contains('hidden');
    if (isEnabled && !isSearching) {
        doubanArea.classList.remove('hidden');
        if (document.getElementById('douban-results').children.length === 0) { renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart); }
    } else { doubanArea.classList.add('hidden'); }
}
function fillSearchInput(title) {
    if (!title) return;
    const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const input = document.getElementById('searchInput');
    if (input) { input.value = safeTitle; input.focus(); showToast('已填充搜索内容，点击搜索按钮开始搜索', 'info'); }
}
function fillAndSearch(title) {
    if (!title) return;
    const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const input = document.getElementById('searchInput');
    if (input) {
        input.value = safeTitle;
        search();
        try {
            const encodedQuery = encodeURIComponent(safeTitle);
            window.history.pushState({ search: safeTitle }, `搜索: ${safeTitle} - LibreTV`, `/s=${encodedQuery}`);
            document.title = `搜索: ${safeTitle} - LibreTV`;
        } catch (e) { console.error('更新浏览器历史失败:', e); }
    }
}
async function fillAndSearchWithDouban(title) {
    if (!title) return;
    const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (typeof selectedAPIs !== 'undefined' && !selectedAPIs.includes('dbzy')) {
        const doubanCheckbox = document.querySelector('input[id="api_dbzy"]');
        if (doubanCheckbox) {
            doubanCheckbox.checked = true;
            if (typeof updateSelectedAPIs === 'function') { updateSelectedAPIs(); } else {
                selectedAPIs.push('dbzy');
                localStorage.setItem('selectedAPIs', JSON.stringify(selectedAPIs));
                const countEl = document.getElementById('selectedAPICount');
                if (countEl) { countEl.textContent = selectedAPIs.length; }
            }
            showToast('已自动选择豆瓣资源API', 'info');
        }
    }
    const input = document.getElementById('searchInput');
    if (input) {
        input.value = safeTitle;
        await search();
        try {
            const encodedQuery = encodeURIComponent(safeTitle);
            window.history.pushState({ search: safeTitle }, `搜索: ${safeTitle} - LibreTV`, `/s=${encodedQuery}`);
            document.title = `搜索: ${safeTitle} - LibreTV`;
        } catch (e) { console.error('更新浏览器历史失败:', e); }
        if (window.innerWidth <= 768) { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    }
}
function renderDoubanMovieTvSwitch() {
    const movieToggle = document.getElementById('douban-movie-toggle');
    const tvToggle = document.getElementById('douban-tv-toggle');
    if (!movieToggle || !tvToggle) return;
    movieToggle.addEventListener('click', function() {
        if (doubanMovieTvCurrentSwitch !== 'movie') {
            movieToggle.classList.add('bg-pink-600', 'text-white'); movieToggle.classList.remove('text-gray-300');
            tvToggle.classList.remove('bg-pink-600', 'text-white'); tvToggle.classList.add('text-gray-300');
            doubanMovieTvCurrentSwitch = 'movie'; doubanCurrentTag = '热门';
            renderDoubanTags(movieTags); setupDoubanRefreshBtn();
            if (localStorage.getItem('doubanEnabled') === 'true') { renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart); }
        }
    });
    tvToggle.addEventListener('click', function() {
        if (doubanMovieTvCurrentSwitch !== 'tv') {
            tvToggle.classList.add('bg-pink-600', 'text-white'); tvToggle.classList.remove('text-gray-300');
            movieToggle.classList.remove('bg-pink-600', 'text-white'); movieToggle.classList.add('text-gray-300');
            doubanMovieTvCurrentSwitch = 'tv'; doubanCurrentTag = '热门';
            renderDoubanTags(tvTags); setupDoubanRefreshBtn();
            if (localStorage.getItem('doubanEnabled') === 'true') { renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart); }
        }
    });
}
function renderDoubanTags(tags) {
    const tagContainer = document.getElementById('douban-tags');
    if (!tagContainer) return;
    const currentTags = doubanMovieTvCurrentSwitch === 'movie' ? movieTags : tvTags;
    tagContainer.innerHTML = '';
    const manageBtn = document.createElement('button');
    manageBtn.className = 'py-1.5 px-3.5 rounded text-sm font-medium transition-all duration-300 bg-[#1a1a1a] text-gray-300 hover:bg-pink-700 hover:text-white border border-[#333] hover:border-white';
    manageBtn.innerHTML = '<span class="flex items-center"><svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>管理标签</span>';
    manageBtn.onclick = function() { showTagManageModal(); };
    tagContainer.appendChild(manageBtn);
    currentTags.forEach(tag => {
        const btn = document.createElement('button');
        let btnClass = 'py-1.5 px-3.5 rounded text-sm font-medium transition-all duration-300 border ';
        if (tag === doubanCurrentTag) { btnClass += 'bg-pink-600 text-white shadow-md border-white'; } else { btnClass += 'bg-[#1a1a1a] text-gray-300 hover:bg-pink-700 hover:text-white border-[#333] hover:border-white'; }
        btn.className = btnClass; btn.textContent = tag;
        btn.onclick = function() {
            if (doubanCurrentTag !== tag) { doubanCurrentTag = tag; doubanPageStart = 0; renderRecommend(doubanCurrentTag, doubanPageSize, doubanPageStart); renderDoubanTags(); }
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
function fetchDoubanTags() {
    const movieTagsTarget = `https://movie.douban.com/j/search_tags?type=movie`
    fetchDoubanData(movieTagsTarget).then(data => { movieTags = data.tags; if (doubanMovieTvCurrentSwitch === 'movie') { renderDoubanTags(movieTags); } }).catch(error => { console.error("获取豆瓣热门电影标签失败：", error); });
    const tvTagsTarget = `https://movie.douban.com/j/search_tags?type=tv`
    fetchDoubanData(tvTagsTarget).then(data => { tvTags = data.tags; if (doubanMovieTvCurrentSwitch === 'tv') { renderDoubanTags(tvTags); } }).catch(error => { console.error("获取豆瓣热门电视剧标签失败：", error); });
}
function renderRecommend(tag, pageLimit, pageStart) {
    const container = document.getElementById("douban-results");
    if (!container) return;
    const loadingOverlayHTML = `<div class="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-10"><div class="flex items-center justify-center"><div class="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin inline-block"></div><span class="text-pink-500 ml-4">加载中...</span></div></div>`;
    container.classList.add("relative");
    container.insertAdjacentHTML('beforeend', loadingOverlayHTML);
    const target = `https://movie.douban.com/j/search_subjects?type=${doubanMovieTvCurrentSwitch}&tag=${tag}&sort=recommend&page_limit=${pageLimit}&page_start=${pageStart}`;
    fetchDoubanData(target).then(data => { renderDoubanCards(data, container); }).catch(error => {
        console.error("获取豆瓣数据失败：", error);
        container.innerHTML = `<div class="col-span-full text-center py-8"><div class="text-red-400">❌ 获取豆瓣数据失败，请稍后重试</div><div class="text-gray-500 text-sm mt-2">提示：使用VPN可能有助于解决此问题</div></div>`;
    });
}
async function fetchDoubanData(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const fetchOptions = {
        signal: controller.signal,
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
            'Referer': 'https://movie.douban.com/',
            'Accept': 'application/json, text/plain, */*',
        }
    };
    try {
        const response = await fetch(PROXY_URL + encodeURIComponent(url), fetchOptions);
        clearTimeout(timeoutId);
        if (!response.ok) { throw new Error(`HTTP error! Status: ${response.status}`); }
        return await response.json();
    } catch (err) {
        console.error("豆瓣 API 请求失败（直接代理）：", err);
        const fallbackUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        try {
            const fallbackResponse = await fetch(fallbackUrl);
            if (!fallbackResponse.ok) { throw new Error(`备用API请求失败! 状态: ${fallbackResponse.status}`); }
            const data = await fallbackResponse.json();
            if (data && data.contents) { return JSON.parse(data.contents); } else { throw new Error("无法获取有效数据"); }
        } catch (fallbackErr) { console.error("豆瓣 API 备用请求也失败：", fallbackErr); throw fallbackErr; }
    }
}
// 核心修复：写死用你自己的图片代理，不走wsrv.nl
function renderDoubanCards(data, container) {
    const fragment = document.createDocument
