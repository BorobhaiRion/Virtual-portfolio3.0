/**
 * Interactions layer.
 *
 * Progressive enhancement only — the content is fully readable without it.
 * Everything here is skipped for reduced-motion visitors and the cursor is
 * disabled on touch devices.
 *
 *   reveals      IntersectionObserver fade-up
 *   cursor       smooth dot + trailing ring (rebuilt, no glitch)
 *   affix        header shadow once the page scrolls
 *   menu         mobile navigation
 *   lightbox     referral letter preview
 *   anchors      smooth in-page scrolling
 */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var touch = window.matchMedia('(hover: none), (pointer: coarse)').matches || 'ontouchstart' in window;

    /* ---------------------------------------------------------------- reveals */

    function initReveals() {
        var items = document.querySelectorAll('.reveal');
        if (!items.length) return;

        function showAll() {
            Array.prototype.forEach.call(items, function (el) {
                el.classList.add('is-visible');
            });
        }

        if (reduceMotion || !('IntersectionObserver' in window)) {
            showAll();
            return;
        }

        var observer;
        try {
            observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
        } catch (error) {
            showAll();
            return;
        }

        // Arm the styles only once the observer exists, so a failure can never
        // leave content permanently hidden.
        root.classList.add('reveals-armed');

        Array.prototype.forEach.call(items, function (el) {
            var rect = el.getBoundingClientRect();
            if (rect.top < (window.innerHeight || document.documentElement.clientHeight) && rect.bottom > 0) {
                el.classList.add('is-visible');
            } else {
                observer.observe(el);
            }
        });
    }

    /* ------------------------------------------------------------------ cursor */

    function initCursor() {
        if (touch || reduceMotion) return;

        var dot = document.createElement('div');
        dot.className = 'cursor-dot';
        var ring = document.createElement('div');
        ring.className = 'cursor-ring';
        document.body.appendChild(dot);
        document.body.appendChild(ring);
        root.classList.add('cursor-active');

        var target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        var dotPos = { x: target.x, y: target.y };
        var ringPos = { x: target.x, y: target.y };
        var visible = false;

        function isInteractive(node) {
            return !!(node && node.closest && node.closest('a, button, [data-cursor], input, textarea, select'));
        }

        function onMove(event) {
            target.x = event.clientX;
            target.y = event.clientY;

            if (!visible) {
                visible = true;
                dot.style.opacity = '1';
                ring.style.opacity = '1';
            }

            ring.classList.toggle('is-hover', isInteractive(event.target));
        }

        function loop() {
            dotPos.x += (target.x - dotPos.x) * 0.35;
            dotPos.y += (target.y - dotPos.y) * 0.35;
            ringPos.x += (target.x - ringPos.x) * 0.16;
            ringPos.y += (target.y - ringPos.y) * 0.16;

            dot.style.transform = 'translate(' + dotPos.x + 'px,' + dotPos.y + 'px) translate(-50%,-50%)';
            ring.style.transform = 'translate(' + ringPos.x + 'px,' + ringPos.y + 'px) translate(-50%,-50%)';

            requestAnimationFrame(loop);
        }

        window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('mouseleave', function () {
            visible = false;
            dot.style.opacity = '0';
            ring.style.opacity = '0';
        });

        requestAnimationFrame(loop);
    }

    /* ------------------------------------------------------------------- affix */

    function initAffix() {
        var header = document.getElementById('site-header');
        if (!header) return;

        function paint() {
            header.setAttribute('data-affix', window.scrollY > 4 ? 'true' : 'false');
        }

        window.addEventListener('scroll', paint, { passive: true });
        paint();
    }

    /* -------------------------------------------------------------------- menu */

    function initMenu() {
        var button = document.getElementById('menu-toggle');
        var menu = document.getElementById('mobile-menu');
        if (!button || !menu) return;

        function setOpen(open) {
            menu.hidden = !open;
            button.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        button.addEventListener('click', function () {
            setOpen(menu.hidden);
        });

        menu.addEventListener('click', function (event) {
            if (event.target.closest('a')) setOpen(false);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !menu.hidden) {
                setOpen(false);
                button.focus();
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 720 && !menu.hidden) setOpen(false);
        });
    }

    /* ---------------------------------------------------------------- lightbox */

    function initLightbox() {
        var box = document.getElementById('lightbox');
        if (!box) return;

        var image = box.querySelector('img');
        var closeBtn = box.querySelector('.lightbox-close');
        var lastFocused = null;

        function open(src, trigger) {
            lastFocused = trigger || document.activeElement;
            image.src = src;
            box.classList.add('is-open');
            box.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            if (closeBtn) closeBtn.focus();
        }

        function close() {
            box.classList.remove('is-open');
            box.setAttribute('aria-hidden', 'true');
            image.removeAttribute('src');
            document.body.style.overflow = '';
            if (lastFocused && lastFocused.focus) lastFocused.focus();
        }

        Array.prototype.forEach.call(document.querySelectorAll('[data-lightbox-src]'), function (trigger) {
            trigger.addEventListener('click', function () {
                open(trigger.getAttribute('data-lightbox-src'), trigger);
            });
        });

        if (closeBtn) closeBtn.addEventListener('click', close);
        box.addEventListener('click', function (event) {
            if (event.target === box) close();
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && box.classList.contains('is-open')) close();
        });
    }

    /* ----------------------------------------------------------------- anchors */

    function initAnchors() {
        Array.prototype.forEach.call(document.querySelectorAll('a[href^="#"]'), function (link) {
            link.addEventListener('click', function (event) {
                var id = link.getAttribute('href').slice(1);
                var targetEl = id ? document.getElementById(id) : null;
                if (!targetEl) return;

                event.preventDefault();
                if (typeof targetEl.focus === 'function') {
                    try {
                        targetEl.focus({ preventScroll: true });
                    } catch (error) {
                        targetEl.focus();
                    }
                }
                targetEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
                if (history.replaceState) {
                    history.replaceState(null, '', '#' + id);
                }
            });
        });
    }

    function initReferenceCards() {
        Array.prototype.forEach.call(document.querySelectorAll('.reference-card'), function (card) {
            card.addEventListener('click', function (event) {
                if (event.target.closest && event.target.closest('a, button')) return;
                var primary = card.querySelector('.reference-contact a, [data-lightbox-src]');
                if (primary && typeof primary.click === 'function') primary.click();
            });
        });
    }

    function initPopups() {
        var popup = document.getElementById('abstract-popup');
        if (!popup) return;

        var body = popup.querySelector('.abstract-popup-body');
        var closeBtn = popup.querySelector('.abstract-popup-close');
        var lastFocused = null;

        function openAbstract(src, trigger) {
            lastFocused = trigger || document.activeElement;
            if (body) body.textContent = 'Loading…';
            popup.classList.add('is-open');
            popup.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            if (closeBtn) closeBtn.focus();

            if (window.fetch) {
                window.fetch(src).then(function (res) {
                    if (!res.ok) throw new Error('fetch failed');
                    return res.text();
                }).then(function (text) {
                    if (body) body.textContent = text;
                }).catch(function () {
                    if (body) body.textContent = 'Could not load the abstract.';
                });
            }
        }

        function close() {
            popup.classList.remove('is-open');
            popup.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            if (lastFocused && lastFocused.focus) lastFocused.focus();
        }

        Array.prototype.forEach.call(document.querySelectorAll('[data-popup-src]'), function (trigger) {
            trigger.addEventListener('click', function (event) {
                event.preventDefault();
                openAbstract(trigger.getAttribute('data-popup-src'), trigger);
            });
        });

        if (closeBtn) closeBtn.addEventListener('click', close);
        popup.addEventListener('click', close);
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && popup.classList.contains('is-open')) close();
        });
    }

    /* -------------------------------------------------------------------- init */

    function init() {
        initReveals();
        initCursor();
        initAffix();
        initMenu();
        initLightbox();
        initAnchors();
        initPopups();
        initReferenceCards();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
