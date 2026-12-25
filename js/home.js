/* Homepage interactions. */
'use strict';
document.addEventListener('DOMContentLoaded', () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Switch between the ten pairs of pose sheets.
    function initializePoseLibrary() {
        const categoryPanel = document.getElementById('category-panel');
        const pairs = new Map(
            [...categoryPanel.querySelectorAll('[data-pose-pair]')].map((pair) => [
                pair.dataset.posePair,
                pair,
            ]),
        );
        const categoryButtons = [...document.querySelectorAll('[data-category]')];
        const descriptions = new Map(
            [...categoryPanel.querySelectorAll('[data-pose-description]')].map((entry) => [
                entry.dataset.poseDescription,
                entry,
            ]),
        );
        let selectedCategory = 'standing';
        let selectionRevision = 0;
        let heightMotion;
        let previewMotion;

        async function selectCategory(slug, { animate = true } = {}) {
            const description = descriptions.get(slug);
            const categoryPair = pairs.get(slug);
            if (!description || !categoryPair || slug === selectedCategory) return;

            const fromHeight = categoryPanel.getBoundingClientRect().height;
            const revision = ++selectionRevision;
            const useMotion =
                animate && !reducedMotion.matches && typeof categoryPanel.animate === 'function';
            heightMotion?.cancel();
            previewMotion?.cancel();
            pairs.get(selectedCategory).hidden = true;
            selectedCategory = slug;
            categoryPanel.classList.toggle('is-switching', useMotion);
            categoryPanel.setAttribute('aria-busy', String(useMotion));

            categoryButtons.forEach((button) =>
                button.setAttribute('aria-pressed', String(button.dataset.category === slug)),
            );
            descriptions.forEach((entry, key) => {
                if (key === slug) entry.removeAttribute('hidden');
                else entry.setAttribute('hidden', 'until-found');
            });

            const title = description.querySelector('h3');
            categoryPanel.setAttribute('aria-labelledby', title.id);
            categoryPair.hidden = false;
            const images = [...categoryPair.querySelectorAll('img')];
            images.forEach((image) => {
                image.loading = 'eager';
            });

            if (!useMotion) return;

            const toHeight = categoryPanel.getBoundingClientRect().height;
            const resizing = categoryPanel.animate(
                [{ height: fromHeight + 'px' }, { height: toHeight + 'px' }],
                { duration: 280, easing: 'cubic-bezier(.25, .65, .25, 1)', fill: 'both' },
            );
            heightMotion = resizing;
            const previewsReady = Promise.allSettled(images.map((image) => image.decode?.()));
            await Promise.all([resizing.finished.catch(() => {}), previewsReady]);
            if (revision !== selectionRevision) return;

            resizing.cancel();
            heightMotion = undefined;
            categoryPanel.classList.remove('is-switching');
            categoryPanel.setAttribute('aria-busy', 'false');
            previewMotion = categoryPair.animate([{ opacity: 0 }, { opacity: 1 }], {
                duration: 155,
                easing: 'ease-out',
            });
        }

        categoryButtons.forEach((button) =>
            button.addEventListener('click', () => selectCategory(button.dataset.category)),
        );
        descriptions.forEach((entry, slug) => {
            entry.addEventListener('beforematch', () => selectCategory(slug, { animate: false }));
        });

        function selectLinkedCategory() {
            const entry = document.getElementById(location.hash.slice(1));
            if (entry?.dataset.poseDescription)
                selectCategory(entry.dataset.poseDescription, { animate: false });
        }
        window.addEventListener('hashchange', selectLinkedCategory);
        window.addEventListener('site-anchor-change', selectLinkedCategory);
        selectLinkedCategory();
    }
    initializePoseLibrary();

    // Move the three decorative layers with the pointer or a swipe.
    function initializeHero() {
        const hero = document.querySelector('.hero-section');
        if (hero) {
            const clampUnit = (value) => Math.max(-1, Math.min(1, value));
            const setShift = (x, y) => {
                hero.style.setProperty('--hero-shift-x', (clampUnit(x) * 20).toFixed(2) + 'px');
                hero.style.setProperty('--hero-shift-y', (clampUnit(y) * 16).toFixed(2) + 'px');
            };
            const resetShift = () => setShift(0, 0);
            hero.addEventListener('pointermove', (event) => {
                if (reducedMotion.matches || event.pointerType === 'touch') return;
                const bounds = hero.getBoundingClientRect();
                setShift(
                    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
                    ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
                );
            });
            hero.addEventListener('pointerleave', (event) => {
                if (event.pointerType !== 'touch') resetShift();
            });

            let touchOrigin;
            hero.addEventListener(
                'touchstart',
                (event) => {
                    touchOrigin =
                        !reducedMotion.matches && event.touches.length === 1 ? event.touches[0] : null;
                    if (!touchOrigin) resetShift();
                },
                { passive: true },
            );
            hero.addEventListener(
                'touchmove',
                (event) => {
                    if (reducedMotion.matches || !touchOrigin || event.touches.length !== 1) return;
                    const touch = event.touches[0];
                    setShift(
                        (touch.clientX - touchOrigin.clientX) / 100,
                        (touch.clientY - touchOrigin.clientY) / 100,
                    );
                },
                { passive: true },
            );
            const finishTouch = () => {
                touchOrigin = null;
                resetShift();
            };
            hero.addEventListener('touchend', finishTouch, { passive: true });
            hero.addEventListener('touchcancel', finishTouch, { passive: true });
            reducedMotion.addEventListener('change', finishTouch);
        }
    }
    initializeHero();

    // Use the YouTube thumbnail with a local fallback.
    function initializeVideo() {
        const videoDialog = document.getElementById('video-dialog');
        const videoTrigger = document.querySelector('.hero-video-trigger');
        const frame = videoDialog.querySelector('.vcm-video-frame');
        const videoUrl = new URL(videoTrigger.href);
        const videoId =
            videoUrl.hostname === 'youtu.be'
                ? videoUrl.pathname.slice(1)
                : videoUrl.hostname === 'www.youtube.com' || videoUrl.hostname === 'youtube.com'
                  ? videoUrl.searchParams.get('v')
                  : null;

        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;

        const preview = videoTrigger.querySelector('.hero-product-photo');
        const fallbackPreview = preview.getAttribute('src');
        const thumbnailBase = 'https://i.ytimg.com/vi/' + videoId;
        preview.addEventListener(
            'error',
            () => {
                preview.addEventListener(
                    'error',
                    () => {
                        preview.src = fallbackPreview;
                    },
                    { once: true },
                );
                preview.src = thumbnailBase + '/mqdefault.jpg';
            },
            { once: true },
        );
        preview.src = thumbnailBase + '/maxresdefault.jpg';

        videoTrigger.addEventListener('click', (event) => {
            if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey ||
                typeof videoDialog.showModal !== 'function'
            )
                return;

            event.preventDefault();
            const iframe = document.createElement('iframe');
            iframe.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?autoplay=1&rel=0';
            iframe.title = 'Vector Character Matrix dynamic symbols demonstration';
            iframe.allow =
                'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            frame.replaceChildren(iframe);
            videoDialog.showModal();
        });
        videoDialog.querySelector('.dialog-close').addEventListener('click', () => videoDialog.close());
        videoDialog.addEventListener('click', (event) => {
            if (event.target === videoDialog || event.target.classList.contains('video-dialog-content'))
                videoDialog.close();
        });
        videoDialog.addEventListener('close', () => {
            frame.replaceChildren();
            videoTrigger.focus({ preventScroll: true });
        });
    }
    initializeVideo();
});
