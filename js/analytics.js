/* Google Analytics for the public VCM site and its directory alias. */
'use strict';
(() => {
    const { hostname, pathname, protocol } = location;
    const publicHost = hostname === 'vectorcharactermatrix.andrewr.online';
    const directoryAlias =
        hostname === 'andrewr.online' &&
        (pathname === '/vectorcharactermatrix' || pathname.startsWith('/vectorcharactermatrix/'));
    if (protocol !== 'https:' || (!publicHost && !directoryAlias)) return;

    // Queue commands while the Google tag loads asynchronously.
    const measurementId = 'G-VTJFJLZYYT';
    window.dataLayer = window.dataLayer || [];
    window.gtag =
        window.gtag ||
        function gtag() {
            window.dataLayer.push(arguments);
        };
    window.gtag('js', new Date());
    window.gtag('config', measurementId);
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(tag);

    // Record intent only. An email link cannot confirm a completed order.
    document.addEventListener('click', (event) => {
        const control = event.target.closest('a,button');
        if (!control) return;
        if (control.matches('.pricing-choice,.pricing-cta')) {
            const card = control.closest('.pricing-card,.pricing-choice');
            const edition = ['bundle', 'male', 'female'].find((key) =>
                card.classList.contains('card-' + key),
            );
            window.gtag('event', 'order_email_click', { edition });
        } else if (control.matches('.pricing-trigger')) window.gtag('event', 'open_pricing');
        else if (control.matches('[data-category]'))
            window.gtag('event', 'select_pose_category', { pose_category: control.dataset.category });
        else if (control.matches('.hero-video-trigger')) window.gtag('event', 'video_preview_click');
    });
})();
