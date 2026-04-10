// =========================================================================
// MARKO KING TV - SUPER FAST PLAYER (STREAM ERRORS DISABLED)
// =========================================================================

const categories = {
    'all': "All Channels", 'jazz_tv': "Jazz TV", 'zong_tv': "Zong TV", 'movies': "Movies", 
    'islamic': "Islamic", 'sports': "Sports", 'news': "News", 'drama': "Drama", 'music': "Music", 'others': "Others"
};

let activeCategory = 'all'; 
let currentChannelId = null;

let player = null; 
let playTimer = null; 
let currentPlayingItem = null; 
let shouldLoadInitialChannel = true;
let currentQuality = 'auto'; 

let allChannels = [];
let channelLists = {};

const THEME_KEY = 'markoking_theme';

// ==========================================
// 1. LOADER SYSTEM
// ==========================================
function updateLoadingProgress(percentage) {
    const loaderBar = document.getElementById('loaderBar');
    const loaderText = document.getElementById('loaderText');
    if(!loaderBar || !loaderText) return;
    
    const currentWidth = parseInt(loaderBar.style.width) || 0;
    if (percentage > currentWidth) {
        loaderBar.style.width = `${percentage}%`;
        loaderText.textContent = `Loading: ${percentage}%`;
    }
}

function hidePreloader() {
    updateLoadingProgress(100);
    const preloader = document.getElementById('preloader');
    setTimeout(() => { if(preloader) preloader.classList.add('hidden'); }, 300);
}

// ==========================================
// 2. THEME SYSTEM
// ==========================================
function initTheme() {
    const themeBtn = document.getElementById('themeSwitcherBtn');
    if (!themeBtn) return;
    
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        themeBtn.textContent = '☀️';
    } else {
        document.body.classList.remove('light-theme');
        themeBtn.textContent = '🌘';
    }

    themeBtn.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        const isLight = document.body.classList.contains('light-theme');
        themeBtn.textContent = isLight ? '☀️' : '🌘';
        localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
    });
}

// ==========================================
// 3. 🚀 AUTO QUALITY LOGIC (INTERNET SPEED KE HISAB SE)
// ==========================================
function getAutoQualityLink(linksData) {
    if (!linksData) return null;
    let targetQuality = '480p'; // Fast loading ke liye default 480p

    if (navigator.connection) {
        let speed = navigator.connection.downlink; // Internet Speed
        let type = navigator.connection.effectiveType;

        if (speed >= 2.0 || type === '4g') {
            targetQuality = '1080p'; // Super Fast Net
        } else if (speed >= 1.0) {
            targetQuality = '720p';  // Normal Net
        } else if (speed >= 0.5) {
            targetQuality = '480p';  // Slow Net
        } else {
            targetQuality = '240p';  // Very Slow Net
        }
    }
    
    return linksData[targetQuality] || linksData['720p'] || linksData['480p'] || linksData['240p'] || linksData['fast'] || Object.values(linksData)[0];
}

function setQuality(quality, isNewLoad = false) {
    if (!currentPlayingItem || !currentPlayingItem.links) return;

    currentQuality = quality;

    // Buttons color update
    document.querySelectorAll('.quality-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.quality === quality);
    });

    let streamUrl = "";
    if (quality === 'auto') {
        streamUrl = getAutoQualityLink(currentPlayingItem.links);
    } else {
        streamUrl = currentPlayingItem.links[quality] || currentPlayingItem.links['auto'] || Object.values(currentPlayingItem.links)[0];
    }

    if (streamUrl && player) {
        const currentTime = isNewLoad ? 0 : player.currentTime();
        const isPaused = isNewLoad ? false : player.paused();

        player.src({ src: streamUrl, type: 'application/x-mpegURL' });

        player.ready(() => {
            if (!isNewLoad) player.currentTime(currentTime);
            if (!isPaused) {
                let playPromise = player.play();
                // Crash ko rokne ke liye error ignore karein
                if (playPromise !== undefined) {
                    playPromise.catch(() => { /* Khamoshi se ignore */ });
                }
            }
        });
    }
}

function renderQualityButtons(channelLinks) {
    const qualityControls = document.getElementById('qualityControls');
    if (!qualityControls) return;
    
    qualityControls.innerHTML = ''; 

    if (!channelLinks) {
        qualityControls.style.display = 'none';
        return;
    }

    qualityControls.style.display = 'flex';

    // AUTO Button
    const autoBtn = document.createElement('button');
    autoBtn.className = `quality-btn ${currentQuality === 'auto' ? 'active' : ''}`;
    autoBtn.dataset.quality = 'auto';
    autoBtn.textContent = 'Auto';
    autoBtn.onclick = () => setQuality('auto');
    qualityControls.appendChild(autoBtn);

    // 1080p, 720p waghaira ke buttons
    for (const [qualityName, url] of Object.entries(channelLinks)) {
        if (qualityName === 'auto' || qualityName === 'fast') continue; 
        
        const btn = document.createElement('button');
        btn.className = `quality-btn ${currentQuality === qualityName ? 'active' : ''}`;
        btn.dataset.quality = qualityName;
        btn.textContent = qualityName.toUpperCase();
        btn.onclick = () => setQuality(qualityName);
        qualityControls.appendChild(btn);
    }
}

// ==========================================
// 4. 📺 CHANNELS DATA (10 JAZZ + 10 ZONG)
// ==========================================
function getHardcodedChannels() {
    return [
        // ================= JAZZ TV CHANNELS (10) =================
        { id: "jazz_1", name: "Geo News🅹", network: "jazz_tv", main_category: "news", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/geo-news-live.webp", links: { "1080p": "https://vodzong.mjunoon.tv:8087/streamtest/geoent-122/live/122H/playlist.m3u8", "720p": "https://vodzong.mjunoon.tv:8087/streamtest/Hum-news-80/live/80M/chunks.m3u8", "480p": "https://vodzong.mjunoon.tv:8087/streamtest/Hum-news-80/live/80M/chunks.m3u8", "240p": "https://vodzong.mjunoon.tv:8087/streamtest/geonews-137/playlist.m3u8", "fast": "https://vodzong.mjunoon.tv:8087/streamtest/Hum-TV-136-3/playlist.m3u8" } },
        { id: "jazz_2", name: "Hum TV🅹", network: "jazz_tv", main_category: "drama", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/HUM-TV-Channel-logo.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_3", name: "ARY Digital🅹", network: "jazz_tv", main_category: "drama", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/ary-digital-live-logo.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_4", name: "PTV Sports🅹", network: "jazz_tv", main_category: "sports", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/1684242189-logo.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_5", name: "Ten Sports🅹", network: "jazz_tv", main_category: "sports", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/ten-sports-hd-logo.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_6", name: "Madni Channel🅹", network: "jazz_tv", main_category: "islamic", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/madani-channel-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_7", name: "Samaa TV🅹", network: "jazz_tv", main_category: "news", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/samaa-tv-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_8", name: "Express News🅹", network: "jazz_tv", main_category: "news", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/express-news-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_9", name: "Cartoon Network🅹", network: "jazz_tv", main_category: "others", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/cartoon-network-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "jazz_10", name: "Filmax🅹", network: "jazz_tv", main_category: "movies", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/filmax-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },

        // ================= ZONG TV CHANNELS (10) =================
        { id: "zong_1", name: "Saudi Quran🅉", network: "zong_tv", main_category: "islamic", logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT4atGM34rXtNQzx2wCnQQVzGSjU805qIOdFw&usqp=CAU", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_2", name: "PTV Home🅉", network: "zong_tv", main_category: "drama", logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSqsvRHu6ZhAQdM0FE5MRF4Goto2-mcA6K4sw&usqp=CAU", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_3", name: "Express Ent🅉", network: "zong_tv", main_category: "drama", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/express-entertainment-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_4", name: "Geo Ent🅉", network: "zong_tv", main_category: "drama", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/geo-entertainment-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_5", name: "Bol News🅉", network: "zong_tv", main_category: "news", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/bol-news-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_6", name: "Dunya News🅉", network: "zong_tv", main_category: "news", logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTk5mYNrIsFgaQacU64xg6TXvnHdDrhK_s1Tg&usqp=CAU", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_7", name: "8XM🅉", network: "zong_tv", main_category: "music", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/8xm-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_8", name: "Champion TV🅉", network: "zong_tv", main_category: "sports", logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTOoWEUxqSt1T1KHUwj-3S_U_TlAZ-JtR1ujQ&usqp=CAU", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_9", name: "Movie One🅉", network: "zong_tv", main_category: "movies", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/movie-one-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } },
        { id: "zong_10", name: "Hum News🅉", network: "zong_tv", main_category: "news", logo: "https://canvas.tamashaweb.com/jazzlive/uploads/channels/logo/hum-news-live.webp", links: { "1080p": "link_here", "720p": "link_here", "480p": "link_here", "240p": "link_here", "fast": "link_here" } }
    ];
}

function loadAppData() {
    updateLoadingProgress(10);
    allChannels = getHardcodedChannels(); 
    channelLists = {}; 
    allChannels.forEach(channel => {
        channelLists[channel.main_category] = channelLists[channel.main_category] || [];
        channelLists[channel.main_category].push(channel);
        channelLists[channel.network] = channelLists[channel.network] || [];
        channelLists[channel.network].push(channel);
    });
    channelLists['all'] = allChannels;
    updateLoadingProgress(50);
}

// ==========================================
// 5. UI RENDERING
// ==========================================
function createChannelItem(channel) {
    const item = document.createElement('div');
    item.className = 'channel-item';
    item.dataset.id = channel.id;
    item.dataset.network = channel.network;
    
    const logo = document.createElement('img');
    logo.className = 'channel-logo';
    logo.src = channel.logo || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    logo.loading = "lazy";
    
    const name = document.createElement('div');
    name.className = 'channel-name';
    name.textContent = channel.name;
    
    item.appendChild(logo); 
    item.appendChild(name);

    if (channel.network === 'jazz_tv') {
        const badge = document.createElement('div'); badge.className = 'channel-network-badge'; badge.textContent = 'JazzFree'; item.appendChild(badge);
    } else if (channel.network === 'zong_tv') {
        const badge = document.createElement('div'); badge.className = 'channel-network-badge'; badge.textContent = 'ZongFree'; item.appendChild(badge);
    }
    item.onclick = () => loadChannel(channel, false);
    return item;
}

function renderChannels(category) {
    updateLoadingProgress(90); 
    const channelGrid = document.getElementById('channelGrid');
    const movieGrid = document.getElementById('movieGrid');
    const movieTitle = document.getElementById('movieListTitle');
    
    if(!channelGrid || !movieGrid) return;
    
    channelGrid.innerHTML = ''; movieGrid.innerHTML = ''; activeCategory = category;
    
    document.querySelectorAll('.category-button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === category);
    });
    
    channelGrid.style.display = (category === 'movies') ? 'none' : 'grid';
    movieGrid.style.display = (category === 'movies' || category === 'all') ? 'grid' : 'none';
    if(movieTitle) movieTitle.style.display = (category === 'movies' || category === 'all') ? 'block' : 'none';

    let channelsToRender = [];
    if (category === 'all') channelsToRender = allChannels;
    else if (category !== 'movies') channelsToRender = channelLists[category] || [];

    channelsToRender.forEach(ch => channelGrid.appendChild(createChannelItem(ch)));
    
    if (shouldLoadInitialChannel && channelsToRender.length > 0) {
        loadChannel(channelsToRender[0], false);
        shouldLoadInitialChannel = false;
    }
}

function renderCategoryButtons() {
    const nav = document.getElementById('categoryNav'); 
    if(!nav) return;
    const navContainer = nav.parentElement; 
    nav.innerHTML = ''; 
    
    let searchWrapper = navContainer.querySelector('.search-bar-in-nav');
    if (!searchWrapper) {
        searchWrapper = document.createElement('div');
        searchWrapper.className = 'search-bar-in-nav';
        searchWrapper.innerHTML = `<input type="text" id="searchInput" placeholder="Search...">`;
        navContainer.prepend(searchWrapper); 
    }

    const displayOrder = ['all', 'jazz_tv', 'zong_tv', 'movies', 'islamic', 'sports', 'news', 'drama', 'music', 'others'];
    displayOrder.forEach(key => {
        if (categories[key]) {
            const button = document.createElement('button');
            button.className = 'category-button';
            button.textContent = categories[key];
            button.dataset.category = key;
            button.onclick = () => renderChannels(key);
            nav.appendChild(button);
        }
    });
    initSearchLogic();
}

function initSearchLogic() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return; 
    searchInput.onkeyup = () => {
        const query = searchInput.value.toLowerCase().trim();
        document.querySelectorAll('.channel-item').forEach(item => {
            const name = item.querySelector('.channel-name').textContent.toLowerCase();
            const network = item.dataset.network || ""; 
            const isMatch = name.includes(query) || (network === 'jazz_tv' && 'jazzfree'.includes(query)) || (network === 'zong_tv' && 'zongfree'.includes(query));
            item.style.display = isMatch ? 'flex' : 'none';
        });
    };
}

// ==========================================
// 6. VIDEO PLAYER (ERRORS DISABLED)
// ==========================================
function initPlayer() {
    if (player) { player.dispose(); }

    let videoContainer = document.getElementById('videoPlayerContainer');
    if (videoContainer && !document.getElementById('mainPlayer')) {
        let newVideo = document.createElement('video');
        newVideo.id = 'mainPlayer';
        newVideo.className = 'video-js vjs-default-skin vjs-big-play-centered';
        newVideo.setAttribute('controls', 'true');
        newVideo.setAttribute('playsinline', 'true');
        newVideo.setAttribute('preload', 'auto');
        const overlay = document.getElementById('premiumLoaderOverlay');
        videoContainer.insertBefore(newVideo, overlay);
    }

    const options = {
        controls: true, autoplay: 'any', preload: 'auto', fluid: true, liveui: true, responsive: true,   
        html5: { vhs: { overrideNative: true, enableLowInitialPlaylist: true, smoothQualityChange: true, bandwidth: 300000 } }
    };
    
    player = videojs('mainPlayer', options);
    
    // NATIVE VIDEOJS ERROR HIDE KAR DIYA
    player.errorDisplay.hide();

    const overlay = document.getElementById('premiumLoaderOverlay');
    
    player.on('waiting', () => { if(overlay) overlay.classList.add('show'); });
    player.on('playing', () => { if(overlay) overlay.classList.remove('show'); if (playTimer) clearTimeout(playTimer); });
    player.on('canplay', () => { if(overlay) overlay.classList.remove('show'); });
    
    // STREAM ERROR BILKUL KHATAM
    player.on('error', () => {
        if(overlay) overlay.classList.add('show');
        if (playTimer) clearTimeout(playTimer);
        
        // Agar net chala gaya hai tou sirf Data Off ka error aayega
        if (!navigator.onLine) { 
            showStylishError("No Internet", "You are offline. Please check connection.", "📡"); 
            return; 
        }
        
        // Agar link masla kare tou khamoshi se 3 second baad auto-retry karega (No popup)
        playTimer = setTimeout(() => {
            if (currentChannelId && currentPlayingItem) {
                const srcLink = currentPlayingItem.links ? getAutoQualityLink(currentPlayingItem.links) : currentPlayingItem.link;
                if (srcLink) {
                    player.src({ src: srcLink, type: 'application/x-mpegURL' });
                    let playPromise = player.play();
                    if (playPromise !== undefined) playPromise.catch(() => {});
                }
            }
        }, 3000); 
    });
}

function loadChannel(channel, isMovie = false) {
    if (!player) return;
    if (!navigator.onLine) { showStylishError("No Internet", "You are offline. Please check connection.", "📡"); return; }

    const overlay = document.getElementById('premiumLoaderOverlay');
    if (overlay) overlay.classList.add('show');

    currentPlayingItem = channel; 
    currentChannelId = channel.id;
    document.title = `${channel.name} - MarkoKING Live TV`;
    
    document.querySelectorAll('.channel-item').forEach(el => el.classList.remove('active'));
    const activeEl = document.querySelector(`[data-id="${channel.id}"]`);
    if (activeEl) activeEl.classList.add('active');

    if (channel.links) {
        renderQualityButtons(channel.links); 
        setQuality(currentQuality, true);
    } 
}

// ==========================================
// 7. OFFLINE ERROR (SIRF INTERNET JANE PAR)
// ==========================================
function showStylishError(title, message, icon = '⚠️') {
    const overlay = document.getElementById('custom-error-overlay');
    const popup = document.getElementById('custom-error-popup');
    if(!overlay || !popup) return;
    
    document.getElementById('error-title').textContent = title;
    document.getElementById('error-message').textContent = message;
    document.getElementById('error-icon').textContent = icon;
    
    overlay.style.display = 'block'; 
    popup.style.display = 'block';
    setTimeout(() => { popup.classList.add('active'); }, 10);
    
    document.getElementById('error-retry-btn').onclick = () => {
        if (navigator.onLine) { 
            hideStylishError(); 
            if (player && currentChannelId) {
                let playPromise = player.play();
                if (playPromise !== undefined) playPromise.catch(() => {});
            }
        }
    };
}

function hideStylishError() {
    const popup = document.getElementById('custom-error-popup');
    const overlay = document.getElementById('custom-error-overlay');
    if(popup) popup.classList.remove('active');
    setTimeout(() => { 
        if(overlay) overlay.style.display = 'none'; 
        if(popup) popup.style.display = 'none'; 
    }, 300);
}

function showNoInternetMessage() { showStylishError("No Internet", "You are offline. Please check connection.", "📡"); }
function hideNoInternetMessage() { hideStylishError(); }

function updatePadding() { 
    const scrollableContent = document.getElementById('scrollableContent');
    const fixedHeader = document.getElementById('fixed-header-section');
    if(!scrollableContent || !fixedHeader) return;
    
    if (window.innerWidth < 768) { 
        scrollableContent.style.paddingTop = `${fixedHeader.offsetHeight + 10}px`; 
    } else { 
        scrollableContent.style.paddingTop = `0px`; 
    } 
}

// ==========================================
// 8. INITIALIZATION
// ==========================================
function initMarkoKingApp() {
    initTheme(); 
    updateLoadingProgress(60); 
    loadAppData(); 
    updateLoadingProgress(80); 
    initPlayer(); 
    renderCategoryButtons(); 
    renderChannels(activeCategory); 
    updatePadding(); 
    hidePreloader(); 
    
    // Sirf Data On/Off ko monitor karega
    window.addEventListener('offline', showNoInternetMessage); 
    window.addEventListener('online', hideNoInternetMessage);
}

document.addEventListener('DOMContentLoaded', initMarkoKingApp);
window.addEventListener('resize', updatePadding);
