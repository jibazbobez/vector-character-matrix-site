/* Shared navigation, product selection and document outline. */
'use strict';
document.addEventListener('DOMContentLoaded', () => {
    // Footer date
    function initializeCopyright() {
        // Use the VCM launch year and update the range when the year changes.
        function updateCopyrightYear() {
            const startYear = 2026;
            const currentYear = new Date().getFullYear();
            const yearText = currentYear > startYear ? `${startYear}–${currentYear}` : String(startYear);
            document.querySelectorAll('#copyright-year').forEach((element) => {
                element.textContent = yearText;
            });
        }
        updateCopyrightYear();
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) updateCopyrightYear();
        });
    }
    initializeCopyright();

    // Header menu, pricing dialog and same-page links
    function initializeNavigation() {
        const menu = document.querySelector('#site-nav');
        const menuButton = document.querySelector('.nav-toggle');
        function closeMenu() {
            menu?.classList.remove('open');
            menuButton?.setAttribute('aria-expanded', 'false');
        }
        function positionMenu() {
            if (!menu || !menuButton) return;
            const parent = menu.parentElement.getBoundingClientRect();
            const button = menuButton.getBoundingClientRect();
            menu.style.setProperty(
                '--menu-left',
                Math.max(0, Math.min(button.left - parent.left, parent.width - 220)) + 'px',
            );
        }
        menuButton?.addEventListener('click', () => {
            positionMenu();
            const open = menuButton.getAttribute('aria-expanded') !== 'true';
            menuButton.setAttribute('aria-expanded', String(open));
            menu.classList.toggle('open', open);
        });
        document.addEventListener('click', (event) => {
            if (!menu?.contains(event.target) && !menuButton?.contains(event.target)) closeMenu();
        });
        menu?.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                closeMenu();
                menuButton.focus();
            }
        });
        menu?.addEventListener('click', (event) => {
            if (event.target.closest('a')) closeMenu();
        });
        window.addEventListener('resize', positionMenu);

        // Product selection
        const pricingTrigger = document.querySelector('.pricing-trigger');
        const pricingDialog = document.getElementById('pricing-dialog');
        if (pricingDialog?.showModal) {
            const pricingTitle = pricingDialog.querySelector('#pricing-dialog-title');
            pricingTrigger?.addEventListener('click', (event) => {
                if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                    return;
                event.preventDefault();
                closeMenu();
                pricingDialog.showModal();
                pricingTitle.focus({ preventScroll: true });
            });
            pricingDialog
                .querySelector('.pricing-dialog-close')
                .addEventListener('click', () => pricingDialog.close());
            pricingDialog.addEventListener('click', (event) => {
                if (event.target === pricingDialog) pricingDialog.close();
            });
            pricingDialog.addEventListener('close', () => pricingTrigger?.focus({ preventScroll: true }));
        }

        // In-page navigation and the mobile contents panel
        const contentsToggle = document.querySelector('.doc-toc-toggle');
        contentsToggle?.addEventListener('click', () =>
            contentsToggle.setAttribute(
                'aria-expanded',
                String(contentsToggle.getAttribute('aria-expanded') !== 'true'),
            ),
        );
        document.querySelectorAll('a[href]').forEach((link) =>
            link.addEventListener('click', (event) => {
                if (
                    event.defaultPrevented ||
                    event.button !== 0 ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                )
                    return;
                const targetUrl = new URL(link.href, location.href);
                const currentPath = location.pathname.replace(/index\.html$/, '');
                if (
                    targetUrl.origin !== location.origin ||
                    targetUrl.pathname.replace(/index\.html$/, '') !== currentPath ||
                    !targetUrl.hash
                )
                    return;
                const target = document.getElementById(decodeURIComponent(targetUrl.hash.slice(1)));
                if (!target) return;
                if (target.closest('[hidden="until-found"]')) return;
                event.preventDefault();
                closeMenu();
                if (link.closest('.doc-toc')) contentsToggle?.setAttribute('aria-expanded', 'false');
                target.scrollIntoView({
                    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                });
                history.replaceState(null, '', targetUrl.hash);
                window.dispatchEvent(new Event('site-anchor-change'));
            }),
        );
    }
    initializeNavigation();

    // Highlight the visible section after scrolling.
    function initializeOutline() {
        const sections = [...document.querySelectorAll('.doc-toc a[href^="#"]')]
            .map((link) => ({ link, target: document.getElementById(link.hash.slice(1)) }))
            .filter((item) => item.target);
        let scheduled = false;
        function updateContents() {
            scheduled = false;
            const anchorOffset = sections.length
                ? parseFloat(getComputedStyle(sections[0].target).scrollMarginTop) || 0
                : 0;
            const boundary =
                Math.max(
                    (document.querySelector('.main-header')?.getBoundingClientRect().bottom || 80) + 32,
                    anchorOffset,
                ) + 1;
            let active;
            sections.forEach((item) => {
                if (item.target.getBoundingClientRect().top <= boundary) active = item;
            });
            if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = sections.at(-1);
            sections.forEach((item) => {
                if (item === active) item.link.setAttribute('aria-current', 'location');
                else item.link.removeAttribute('aria-current');
            });
        }
        if (sections.length) {
            updateContents();
            window.addEventListener(
                'scroll',
                () => {
                    if (!scheduled) {
                        scheduled = true;
                        requestAnimationFrame(updateContents);
                    }
                },
                { passive: true },
            );
            window.addEventListener('resize', updateContents);
        }
    }
    initializeOutline();
});
