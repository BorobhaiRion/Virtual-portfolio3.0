/**
 * Command palette (Ctrl/Cmd+K).
 *
 * Jump to any page, copy the email address, toggle the theme, open external
 * profiles or download the CV.
 */
(function () {
    'use strict';

    var EMAIL = 'rion801@gmail.com';

    var actions = [
        { label: 'Go to Home', hint: '/', run: function () { go('/'); } },
        { label: 'Go to About', hint: '/about.html', run: function () { go('/about.html'); } },
        { label: 'Go to Works', hint: '/works.html', run: function () { go('/works.html'); } },
        { label: 'Go to Experience', hint: '/experience.html', run: function () { go('/experience.html'); } },
        { label: 'Go to References', hint: '/experience.html#references', run: function () { go('/experience.html#references'); } },
        { label: 'Go to Arduino Line Follower Robot', hint: '/linefollower.html', run: function () { go('/linefollower.html'); } },
        { label: 'Download CV', hint: 'document', run: function () { go('/Md_Foize_Khan_Rion_CV.docx'); } },
        { label: 'Copy email address', hint: EMAIL, run: copyEmail },
        { label: 'Toggle theme (light / dark)', hint: 'Ctrl+Shift+L', run: toggleTheme },
        { label: 'Open GitHub profile', hint: 'external', run: function () { openExternal('https://github.com/BorobhaiRion'); } },
        { label: 'Open LinkedIn profile', hint: 'external', run: function () { openExternal('https://www.linkedin.com/in/rionkhan801/'); } },
        { label: 'Open Photography / Photons', hint: 'external', run: function () { openExternal('https://photonsborobhairion.netlify.app/'); } },
        { label: 'Open UniCircle project', hint: 'external', run: function () { openExternal('https://borobhairion.github.io/Unicircle/'); } },
        { label: 'Open Solvio Ai Hackathon repository', hint: 'external', run: function () { openExternal('https://github.com/BorobhaiRion/AquAlert'); } }
    ];

    var palette = null;
    var input = null;
    var list = null;
    var headerLabel = null;
    var filtered = actions.slice();
    var selected = 0;
    var lastFocused = null;

    function go(url) {
        window.location.href = url;
    }

    function openExternal(url) {
        window.open(url, '_blank', 'noopener');
    }

    function toggleTheme() {
        var theme = window.SiteTheme || window.RetroTheme;
        if (theme) theme.toggle();
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function copyEmail() {
        var done = function () {
            if (headerLabel) {
                headerLabel.textContent = 'Copied ' + EMAIL;
                window.setTimeout(function () {
                    headerLabel.textContent = 'Search';
                }, 1800);
            }
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(EMAIL).then(done, fallback);
        } else {
            fallback();
        }

        function fallback() {
            var helper = document.createElement('textarea');
            helper.value = EMAIL;
            helper.setAttribute('readonly', '');
            helper.style.position = 'fixed';
            helper.style.left = '-9999px';
            document.body.appendChild(helper);
            helper.select();
            try {
                document.execCommand('copy');
                done();
            } catch (error) {
                /* nothing more we can do */
            }
            document.body.removeChild(helper);
        }
    }

    function build() {
        palette = document.createElement('div');
        palette.className = 'palette';
        palette.id = 'palette';
        palette.setAttribute('role', 'dialog');
        palette.setAttribute('aria-modal', 'true');
        palette.setAttribute('aria-label', 'Command palette');
        palette.innerHTML =
            '<div class="palette-box">' +
                '<header><span id="palette-title">Search</span><span>Esc to close</span></header>' +
                '<input class="palette-input" id="palette-input" type="text" placeholder="Type a command or page…" aria-label="Search commands" autocomplete="off" spellcheck="false">' +
                '<ul class="palette-list" id="palette-list" role="listbox" aria-label="Commands"></ul>' +
            '</div>';
        document.body.appendChild(palette);

        input = palette.querySelector('.palette-input');
        list = palette.querySelector('.palette-list');
        headerLabel = palette.querySelector('#palette-title');

        input.addEventListener('input', function () {
            render(input.value);
        });
        input.addEventListener('keydown', onKeydown);

        palette.addEventListener('mousedown', function (event) {
            if (event.target === palette) close();
        });
    }

    function render(query) {
        var needle = (query || '').trim().toLowerCase();
        filtered = needle
            ? actions.filter(function (action) {
                return (action.label + ' ' + action.hint).toLowerCase().indexOf(needle) !== -1;
            })
            : actions.slice();

        selected = 0;
        list.innerHTML = '';

        if (!filtered.length) {
            var empty = document.createElement('li');
            empty.className = 'palette-empty';
            empty.textContent = 'No matching commands.';
            list.appendChild(empty);
            return;
        }

        filtered.forEach(function (action, index) {
            var item = document.createElement('li');
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
            item.innerHTML = '<span>' + escapeHtml(action.label) + '</span><span class="hint">' + escapeHtml(action.hint) + '</span>';
            item.addEventListener('mouseenter', function () {
                select(index);
            });
            item.addEventListener('click', function () {
                selected = index;
                runSelected();
            });
            list.appendChild(item);
        });
    }

    function select(index) {
        if (!filtered.length) return;
        selected = (index + filtered.length) % filtered.length;
        Array.prototype.forEach.call(list.children, function (item, i) {
            item.setAttribute('aria-selected', i === selected ? 'true' : 'false');
        });
    }

    function runSelected() {
        var action = filtered[selected];
        if (!action) return;
        close();
        action.run();
    }

    function onKeydown(event) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            select(selected + 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            select(selected - 1);
        } else if (event.key === 'Enter') {
            event.preventDefault();
            runSelected();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            close();
        }
    }

    function open() {
        if (!palette) build();
        lastFocused = document.activeElement;
        palette.classList.add('is-open');
        input.value = '';
        render('');
        input.focus();
    }

    function close() {
        if (!palette) return;
        palette.classList.remove('is-open');
        if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    function toggle() {
        if (palette && palette.classList.contains('is-open')) {
            close();
        } else {
            open();
        }
    }

    document.addEventListener('keydown', function (event) {
        var key = event.key === 'k' ? 'k' : event.key === 'K' ? 'k' : event.key;
        if ((event.ctrlKey || event.metaKey) && key === 'k') {
            event.preventDefault();
            toggle();
        }
    });

    document.addEventListener('click', function (event) {
        var trigger = event.target.closest ? event.target.closest('#palette-open') : null;
        if (trigger) {
            event.preventDefault();
            open();
        }
    });

    window.SitePalette = { open: open, close: close };
    window.RetroPalette = window.SitePalette;
})();
