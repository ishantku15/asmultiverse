document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('appGrid');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const searchInput = document.getElementById('searchInput');
    let appsData = [];
    let debounceTimer = null;

    // ───────────────────────────────────────────────
    // Skeleton Loading State
    // ───────────────────────────────────────────────
    function showSkeletons(count) {
        grid.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = 'app-card skeleton-card';
            skeleton.setAttribute('aria-hidden', 'true');
            skeleton.innerHTML = `
                <div class="skeleton-banner skeleton-pulse"></div>
                <div style="padding: 0.8rem;">
                    <div class="skeleton-title skeleton-pulse"></div>
                    <div class="skeleton-subtitle skeleton-pulse"></div>
                    <div class="skeleton-desc skeleton-pulse"></div>
                    <div class="skeleton-meta skeleton-pulse"></div>
                </div>
            `;
            grid.appendChild(skeleton);
        }
    }

    // Show 6 skeleton cards while data loads
    showSkeletons(6);

    // ───────────────────────────────────────────────
    // Scroll-to-Top Button
    // ───────────────────────────────────────────────
    const scrollTopBtn = document.createElement('button');
    scrollTopBtn.className = 'scroll-to-top-btn';
    scrollTopBtn.setAttribute('aria-label', 'Scroll to top');
    scrollTopBtn.innerHTML = '<i class="fas fa-chevron-up"></i>';
    scrollTopBtn.style.cssText = `
        position: fixed;
        bottom: 90px;
        right: 20px;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        border: none;
        background: linear-gradient(135deg, #7b4dff, #5e35b1);
        color: #fff;
        font-size: 1.1rem;
        cursor: pointer;
        z-index: 999;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.3s ease, visibility 0.3s ease, transform 0.3s ease;
        box-shadow: 0 4px 15px rgba(123, 77, 255, 0.4);
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    document.body.appendChild(scrollTopBtn);

    scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', () => {
        if (window.scrollY > 400) {
            scrollTopBtn.style.opacity = '1';
            scrollTopBtn.style.visibility = 'visible';
        } else {
            scrollTopBtn.style.opacity = '0';
            scrollTopBtn.style.visibility = 'hidden';
        }
    }, { passive: true });

    // ───────────────────────────────────────────────
    // IntersectionObserver for Card Entry Animation
    // ───────────────────────────────────────────────
    const cardObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                cardObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
    });

    // ───────────────────────────────────────────────
    // Load Apps from Global Data (data.js) or Firebase
    // ───────────────────────────────────────────────
    if (typeof db !== 'undefined' && db !== null) {
        // Fetch from Firebase
        console.log("Fetching apps from Firebase...");
        db.collection("apps").get().then((querySnapshot) => {
            appsData = [];
            querySnapshot.forEach((doc) => {
                appsData.push(doc.data());
            });

            if (appsData.length === 0 && window.appsData) {
                console.warn("Firebase collection is empty. Falling back to data.js");
                appsData = window.appsData;
            }
            renderApps(appsData);
        }).catch((error) => {
            console.error("Error fetching from Firebase: ", error);
            appsData = window.appsData || [];
            renderApps(appsData);
        });
    } else {
        // Fallback to data.js
        if (window.appsData) {
            appsData = window.appsData;
        } else {
            console.warn('appsData not found. Checking if data.js is loaded.');
            appsData = [];
        }
        renderApps(appsData);
    }

    // ───────────────────────────────────────────────
    // Search Functionality with 300ms Debounce
    // ───────────────────────────────────────────────
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                const query = e.target.value.toLowerCase().trim();
                const filtered = appsData.filter(app =>
                    app.name.toLowerCase().includes(query) ||
                    (app.developer && app.developer.toLowerCase().includes(query)) ||
                    app.tags.some(tag => tag.toLowerCase().includes(query))
                );
                renderApps(filtered);
            }, 300);
        });
    }

    // ───────────────────────────────────────────────
    // Render Apps
    // ───────────────────────────────────────────────
    function renderApps(apps) {
        grid.innerHTML = '';
        if (apps.length === 0) {
            grid.innerHTML = '<p style="color: white; text-align: center; grid-column: 1/-1;">No apps found.</p>';
            return;
        }

        apps.forEach((app, index) => {
            const card = document.createElement('div');
            card.className = 'app-card';
            // Stagger animation delay capped at 0.6s max
            const delay = Math.min(index * 0.1, 0.6);
            card.style.animationDelay = `${delay}s`;

            // Determine Badge
            let badge = '';
            if (app.tags.includes('New')) {
                badge = '<span class="tag-badge">NEW</span>';
            } else if (app.tags.includes('Popular')) {
                badge = '<span class="tag-badge popular">POPULAR</span>';
            }

            // Description preview — first 80 chars, cleaned of emoji/newlines
            const rawDesc = app.description || '';
            const cleanDesc = rawDesc.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
            const descPreview = cleanDesc.length > 80
                ? cleanDesc.substring(0, 80) + '…'
                : cleanDesc;

            // Meta info: downloads & size
            const downloadsText = app.downloads || '';
            const sizeText = app.size || '';

            card.innerHTML = `
                <a href="details.html?id=${app.id}" style="text-decoration: none; display: block; color: inherit;">
                    <div class="app-banner-container">
                        <img src="${app.iconUrl}" alt="${app.name}" class="app-banner" loading="lazy" onerror="this.src='https://via.placeholder.com/300x180/1a1a2e/ffffff?text=${encodeURIComponent(app.name)}'">
                        ${badge}
                    </div>
                    <div class="app-content-container" style="padding-bottom: 0.5rem;">
                        <h3 class="app-title-centered">${app.name}</h3>
                        <p class="app-subtitle-centered">${app.developer}</p>
                        ${descPreview ? `<p class="app-desc-preview">${descPreview}</p>` : ''}
                        ${(downloadsText || sizeText) ? `
                        <div class="app-card-meta">
                            ${downloadsText ? `<span><i class="fas fa-download" aria-hidden="true"></i> ${downloadsText}</span>` : ''}
                            ${sizeText ? `<span><i class="fas fa-hdd" aria-hidden="true"></i> ${sizeText}</span>` : ''}
                        </div>` : ''}
                    </div>
                </a>
                <div class="app-content-container" style="padding-top: 0; flex: 1; justify-content: flex-end;">
                    <div class="action-buttons-row">
                        ${app.showStudyNow === true ? `<a href="${app.studyNowUrl}" class="btn btn-explore" target="_blank"><i class="fas fa-book-reader"></i> STUDY NOW</a>` : ''}
                        ${app.showDownload !== false ? `<a href="${app.downloadUrl}" class="btn btn-enroll" target="_blank"><i class="fas fa-cloud-download-alt"></i> DOWNLOAD</a>` : ''}
                    </div>
                </div>
            `;
            grid.appendChild(card);

            // Observe card for viewport entry animation
            cardObserver.observe(card);

            // Inject Native Ad Card every 3 apps (Mobile Only)
            if ((index + 1) % 3 === 0 && index !== apps.length - 1) {
                const adCard = document.createElement('div');
                adCard.className = 'ad-card ad-mobile-only';
                adCard.style.animationDelay = `${Math.min((index + 1) * 0.1, 0.6)}s`;
                adCard.innerHTML = `
                    <span class="premium-ad-label">Sponsored</span>
                    <ins class="adsbygoogle"
                         style="display:block"
                         data-ad-format="fluid"
                         data-ad-layout-key="-6t+ed+2i-1n-4w"
                         data-ad-client="ca-pub-6608561504651468"
                         data-ad-slot="1884895487"></ins>
                `;
                grid.appendChild(adCard);

                // Initialize AdSense unit safely after adding to DOM
                setTimeout(() => {
                    try {
                        (window.adsbygoogle = window.adsbygoogle || []).push({});
                    } catch (e) {
                        console.error('AdSense injection error:', e);
                    }
                }, 100);
            }
        });

        // Native ads initialization skipped as we use custom image ad
    }

    // ───────────────────────────────────────────────
    // Filter Functionality
    // ───────────────────────────────────────────────
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            filterBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked
            btn.classList.add('active');

            const filterValue = btn.getAttribute('data-filter');

            if (filterValue === 'all') {
                renderApps(appsData);
            } else {
                const filtered = appsData.filter(app => app.tags.includes(filterValue));
                renderApps(filtered);
            }
        });
    });
});
