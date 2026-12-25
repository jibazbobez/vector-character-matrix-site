/* Inline galleries and the shared image viewer. */
'use strict';
document.addEventListener('DOMContentLoaded', () => {
    // Keep each carousel independent.
    function initializeSlides() {
        // The visitor controls comparison galleries with buttons, keys or swipes.
        document.querySelectorAll('[data-gallery]').forEach((gallery) => {
            const slides = [...gallery.querySelectorAll('.comparison-slide')];
            const counter = gallery.querySelector('.gallery-position');
            let index = 0;
            function show(next) {
                index = (next + slides.length) % slides.length;
                slides.forEach((slide, number) => {
                    slide.hidden = number !== index;
                });
                counter.textContent = index + 1 + ' / ' + slides.length;
            }
            gallery.querySelector('[data-gallery-previous]').addEventListener('click', () => show(index - 1));
            gallery.querySelector('[data-gallery-next]').addEventListener('click', () => show(index + 1));
            gallery.addEventListener('keydown', (event) => {
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                    event.preventDefault();
                    show(index + (event.key === 'ArrowRight' ? 1 : -1));
                }
            });
            let startX, startY;
            gallery.addEventListener(
                'touchstart',
                (event) => {
                    startX = event.changedTouches[0].clientX;
                    startY = event.changedTouches[0].clientY;
                },
                { passive: true },
            );
            gallery.addEventListener(
                'touchend',
                (event) => {
                    const deltaX = event.changedTouches[0].clientX - startX;
                    const deltaY = event.changedTouches[0].clientY - startY;
                    if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5)
                        show(index + (deltaX < 0 ? 1 : -1));
                },
                { passive: true },
            );
        });
    }
    initializeSlides();

    // Build the viewer from the links in the selected group.
    function initializeImageViewer() {
        const galleryDialog = document.getElementById('image-dialog');
        const galleryImage = document.getElementById('dialog-image');
        const galleryCaption = document.getElementById('dialog-caption');
        const previous = galleryDialog?.querySelector('.dialog-previous');
        const next = galleryDialog?.querySelector('.dialog-next');
        const imageScroll = galleryDialog?.querySelector('.dialog-image-scroll');
        let gallery = [],
            galleryIndex = 0,
            galleryTrigger;
        function showImage(index) {
            galleryIndex = (index + gallery.length) % gallery.length;
            const link = gallery[galleryIndex],
                image = link.querySelector('img');
            if (link.dataset.poseSet) galleryDialog.dataset.poseSet = link.dataset.poseSet;
            else delete galleryDialog.dataset.poseSet;
            galleryImage.src = link.href;
            galleryImage.alt = image?.alt || '';
            imageScroll.scrollTo(0, 0);
            const captionNode = link.closest('figure')?.querySelector('figcaption');
            const caption = captionNode?.children.length
                ? [...captionNode.children].map((x) => x.textContent.trim()).join(' · ')
                : captionNode?.textContent || image?.alt || '';
            galleryCaption.textContent =
                (link.matches('[data-pose-set]') ? galleryImage.alt : caption) +
                (gallery.length > 1 ? ' · ' + (galleryIndex + 1) + ' / ' + gallery.length : '');
            previous.hidden = next.hidden = gallery.length < 2;
        }
        document.querySelectorAll('.screenshot-preview').forEach((link) =>
            link.addEventListener('click', (event) => {
                if (
                    !galleryDialog?.showModal ||
                    event.button !== 0 ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                )
                    return;
                event.preventDefault();
                galleryTrigger = link;
                const group = link.closest('[data-gallery], [data-image-gallery]');
                gallery = group ? [...group.querySelectorAll('.screenshot-preview')] : [link];
                const poseSheet = link.matches('[data-pose-set]');
                galleryDialog.toggleAttribute('data-pose-view', poseSheet);
                showImage(gallery.indexOf(link));
                galleryDialog.showModal();
            }),
        );
        galleryDialog?.querySelector('.dialog-close').addEventListener('click', () => galleryDialog.close());
        previous?.addEventListener('click', () => showImage(galleryIndex - 1));
        next?.addEventListener('click', () => showImage(galleryIndex + 1));
        galleryDialog?.addEventListener('keydown', (event) => {
            if (gallery.length < 2) return;
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault();
                showImage(galleryIndex + (event.key === 'ArrowRight' ? 1 : -1));
            }
        });
        galleryDialog?.addEventListener('click', (event) => {
            if (event.target === galleryDialog || event.target.classList.contains('dialog-figure'))
                galleryDialog.close();
        });
        galleryDialog?.addEventListener('close', () => {
            galleryImage.removeAttribute('src');
            galleryTrigger?.focus({ preventScroll: true });
        });
    }
    initializeImageViewer();
});
