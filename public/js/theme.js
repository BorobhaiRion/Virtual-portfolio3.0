/**
 * Theme controller.
 *
 * The initial theme is resolved before first paint by the inline script in
 * views/partials/head.ejs. This file owns the toggle button, the keyboard
 * shortcut and persistence. The palette uses the same API.
 *
 * Exposes window.SiteTheme (and the legacy window.RetroTheme alias).
 */
(function () {
    'use strict';

    var STORAGE_KEY = 'theme';
    var root = document.documentElement;

    var COLORS = {
        light: '#ffffff',
        dark: '#09090b'
    };

    function current() {
        return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function set(theme, persist) {
        theme = theme === 'dark' ? 'dark' : 'light';
        root.setAttribute('data-theme', theme);

        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            meta.setAttribute('content', COLORS[theme]);
        }

        var button = document.getElementById('theme-toggle');
        if (button) {
            button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
            button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
        }

        if (persist) {
            try {
                window.localStorage.setItem(STORAGE_KEY, theme);
            } catch (error) {
                /* private mode — the choice just will not persist */
            }
        }

        try {
            window.dispatchEvent(new CustomEvent('sitethemechange', { detail: { theme: theme } }));
        } catch (error) {
            /* CustomEvent unavailable — nothing depends on this */
        }
    }

    function toggle() {
        set(current() === 'dark' ? 'light' : 'dark', true);
    }

    function wire() {
        set(current(), false);

        var button = document.getElementById('theme-toggle');
        if (button) {
            button.addEventListener('click', toggle);
        }

        document.addEventListener('keydown', function (event) {
            var key = event.key === 'L' ? 'l' : event.key;
            if ((event.ctrlKey || event.metaKey) && event.shiftKey && key === 'l') {
                event.preventDefault();
                toggle();
            }
        });
    }

    window.SiteTheme = { get: current, set: set, toggle: toggle };
    window.RetroTheme = window.SiteTheme;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', wire);
    } else {
        wire();
    }
})();
