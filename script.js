// ===== Intro splash ========================================================
// The name is knocked out of a paper-coloured plate, so each letterform is a
// hole onto the page. Pushing in on the D's stem drives that hole past the
// edges of the viewport, which is what "reveals" the site.
//
// The plate is display:none in CSS and only switched on here, so a visitor
// without JS lands on the page rather than behind an overlay nothing can
// dismiss. prefers-reduced-motion skips it entirely.

(function intro() {
    const el = document.getElementById('intro');
    const svg = document.getElementById('intro-svg');
    const zoom = document.getElementById('intro-zoom');
    if (!el || !svg || !zoom) return;

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.remove();
        return;
    }

    const LINES = [document.getElementById('intro-l1'), document.getElementById('intro-l2')];
    const TARGET_LINE = 1;   // "PATADE"
    const TARGET_CHAR = 4;   // the D
    const HOLD_MS = 620;
    const ZOOM_MS = 1500;
    const CLEARANCE = 1.9;   // how far past the viewport edge to drive the hole

    const root = document.documentElement;
    let finished = false;

    function finish() {
        if (finished) return;
        finished = true;
        root.classList.remove('intro-lock');
        el.classList.add('intro--out');
        setTimeout(() => el.remove(), 320);
    }

    // Text inside <defs> is never laid out, so getExtentOfChar can't measure the
    // mask copy. Measure unpainted clones in the rendering tree instead; they
    // share the same class, so the same font rules apply.
    function measurers() {
        return LINES.map(line => {
            const m = line.cloneNode(true);
            m.removeAttribute('id');
            m.setAttribute('fill', 'none');
            m.setAttribute('stroke', 'none');
            zoom.appendChild(m);
            return m;
        });
    }

    // Rasterise one glyph and return, as fractions of its advance width, the
    // centre and thickness of its widest solid run at mid-cap-height.
    function probeStem(ch) {
        const fallback = { centre: 0.2, width: 0.2 };
        try {
            const cs = getComputedStyle(LINES[TARGET_LINE]);
            const size = 200;
            const cv = document.createElement('canvas');
            cv.width = Math.ceil(size * 2);
            cv.height = Math.ceil(size * 2);
            const cx = cv.getContext('2d');
            if (!cx) return fallback;
            cx.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
            cx.textAlign = 'left';
            cx.textBaseline = 'alphabetic';
            const baseline = Math.round(size * 1.3);
            cx.fillStyle = '#000';
            cx.fillText(ch, 0, baseline);

            const advance = cx.measureText(ch).width;
            if (!advance) return fallback;

            const row = Math.round(baseline - size * 0.36);  // mid cap height
            const px = cx.getImageData(0, row, cv.width, 1).data;
            let best = { start: 0, len: 0 };
            let run = 0;
            for (let i = 0; i <= cv.width; i++) {
                const solid = i < cv.width && px[i * 4 + 3] > 128;
                if (solid) {
                    run++;
                } else {
                    if (run > best.len) best = { start: i - run, len: run };
                    run = 0;
                }
            }
            if (!best.len) return fallback;
            return {
                centre: (best.start + best.len / 2) / advance,
                width: best.len / advance,
            };
        } catch (e) {
            return fallback;
        }
    }

    let started = false;

    function start() {
        if (started || finished) return;
        started = true;
        const probes = measurers();

        // Fit the viewBox around the two lines so the block reads the same at
        // any aspect ratio.
        try {
            const boxes = probes.map(p => p.getBBox());
            const x0 = Math.min(...boxes.map(b => b.x));
            const x1 = Math.max(...boxes.map(b => b.x + b.width));
            const y0 = Math.min(...boxes.map(b => b.y));
            const y1 = Math.max(...boxes.map(b => b.y + b.height));
            const pad = (x1 - x0) * 0.09;
            let vx = x0 - pad, vy = y0 - pad;
            let vw = (x1 - x0) + pad * 2, vh = (y1 - y0) + pad * 2;

            // Grow the short side so the viewBox matches the viewport's aspect
            // ratio. With preserveAspectRatio="meet" a mismatched ratio letterboxes
            // the SVG, and since the container is transparent those bands would
            // leak the page around the plate. Matching the ratio means the plate
            // fills the screen at any window shape, portrait phones included.
            const aspect = window.innerWidth / Math.max(1, window.innerHeight);
            if (vw / vh < aspect) {
                const w = vh * aspect;
                vx -= (w - vw) / 2;
                vw = w;
            } else {
                const h = vw / aspect;
                vy -= (h - vh) / 2;
                vh = h;
            }
            svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);

            // A modest margin past the viewBox is all the plate needs: scaling up
            // about an interior point only ever grows it. Keeping the mask region
            // small also keeps it rasterisable, a region tens of thousands of
            // units square blows past the surface limit and Chrome drops the mask.
            const grow = 0.12;
            const box = {
                x: vx - vw * grow,
                y: vy - vh * grow,
                width: vw * (1 + grow * 2),
                height: vh * (1 + grow * 2),
            };
            ['intro-plate', 'intro-mask-bg'].forEach(id => {
                const r = document.getElementById(id);
                if (r) Object.keys(box).forEach(k => r.setAttribute(k, box[k]));
            });
            const mask = document.getElementById('intro-knock');
            if (mask) Object.keys(box).forEach(k => mask.setAttribute(k, box[k]));
        } catch (e) { /* keep the authored geometry */ }

        // Centre of the target glyph's stem, in the same user space the zoom
        // transform lives in.
        let ext;
        try {
            ext = probes[TARGET_LINE].getExtentOfChar(TARGET_CHAR);
        } catch (e) {
            probes.forEach(p => p.remove());
            finish();
            return;
        }

        // Find the glyph's thickest vertical bar by rasterising it offscreen and
        // scanning a row across its middle. Eyeballing these fractions puts the
        // origin near the edge of the stem rather than its centre, and the hole's
        // edge then sweeps across the screen during the push instead of opening
        // out from within it.
        const stem = probeStem(LINES[TARGET_LINE].textContent[TARGET_CHAR]);

        const ox = ext.x + ext.width * stem.centre;
        const oy = ext.y + ext.height * 0.5;
        zoom.style.transformOrigin = `${ox}px ${oy}px`;

        // Drive the bar wider than the viewport. Its width is the binding
        // constraint, the bar already spans the cap height vertically.
        const ctm = svg.getScreenCTM();
        const unitsToPx = ctm ? Math.abs(ctm.a) : 1;
        const stemPx = Math.max(1, ext.width * stem.width * unitsToPx);
        const scale = Math.max(24, (window.innerWidth / stemPx) * CLEARANCE);

        probes.forEach(p => p.remove());

        // Settle the letters, hold, then push through.
        zoom.style.transform = 'scale(1.075)';
        requestAnimationFrame(() => {
            el.classList.add('intro--settling');
            zoom.style.transform = 'scale(1)';
        });

        setTimeout(() => {
            if (finished) return;
            el.classList.remove('intro--settling');
            el.classList.add('intro--zooming');
            el.style.setProperty('--intro-zoom-ms', ZOOM_MS + 'ms');
            zoom.style.transform = `scale(${scale})`;
            // Hand over slightly before the transition ends, while the hole
            // already covers the screen.
            setTimeout(finish, ZOOM_MS - 140);
        }, HOLD_MS + 380);
    }

    el.classList.add('intro--on');
    root.classList.add('intro-lock');

    ['click', 'keydown', 'wheel', 'touchstart'].forEach(evt =>
        window.addEventListener(evt, finish, { once: true, passive: true }));

    // Metrics are meaningless until the webfont is in.
    const fonts = document.fonts;
    if (fonts && fonts.ready) {
        fonts.ready.then(start);
        setTimeout(start, 2500);  // no-op once started; covers a font that never resolves
    } else {
        start();
    }
})();

// ===== Collapsible rows ====================================================
// Rows open on hover where a real pointer exists, and on click or keyboard
// focus everywhere. Heights are set here in pixels rather than in CSS: this
// engine will interpolate neither grid-template-rows 0fr to 1fr nor
// height 0 to auto, and a declared transition on either leaves the row pinned
// shut. Collapsing only switches on here, so without JS the page is fully open.

(function collapsibles() {
    const rows = Array.from(document.querySelectorAll('.row')).filter(
        r => r.querySelector('.row-toggle') && r.querySelector('.row-collapse'));
    if (!rows.length) return;

    document.documentElement.classList.add('js-collapse');

    const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Dwell time before a hover opens anything. Without it, dragging the
    // pointer down the page expands every row it crosses and shifts all the
    // content below on the way.
    const HOVER_DELAY = 350;

    // The open height is always an explicit pixel value, never auto. Settling to
    // auto after opening makes the close snap: auto is not interpolatable, and
    // pinning a pixel height first does not help because the used value is
    // unchanged, so the browser sees no before-change style to animate from.
    // A ResizeObserver keeps the pinned value honest when content reflows.
    function contentHeight(row) {
        const inner = row.querySelector('.row-collapse-inner');
        return inner.scrollHeight;
    }

    function open(row) {
        const box = row.querySelector('.row-collapse');
        const toggle = row.querySelector('.row-toggle');
        row.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
        box.style.height = contentHeight(row) + 'px';
    }

    function close(row) {
        const box = row.querySelector('.row-collapse');
        const toggle = row.querySelector('.row-toggle');
        row.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        box.style.height = '0px';
    }

    rows.forEach(row => {
        const box = row.querySelector('.row-collapse');

        // Keep the pinned height correct when the content reflows, without
        // animating the correction.
        if ('ResizeObserver' in window) {
            new ResizeObserver(() => {
                if (!row.classList.contains('is-open')) return;
                const target = contentHeight(row) + 'px';
                if (box.style.height === target) return;
                const keep = box.style.transition;
                box.style.transition = 'none';
                box.style.height = target;
                void box.offsetHeight;
                box.style.transition = keep;
            }).observe(row.querySelector('.row-collapse-inner'));
        }

        if (canHover) {
            let dwell = null;

            row.addEventListener('mouseenter', () => {
                if (row.classList.contains('is-pinned')) return;
                clearTimeout(dwell);
                dwell = setTimeout(() => open(row), HOVER_DELAY);
            });

            row.addEventListener('mouseleave', () => {
                // Leaving before the dwell elapses cancels the pending open,
                // so a row the pointer merely passed over never expands.
                clearTimeout(dwell);
                if (!row.classList.contains('is-pinned')) close(row);
            });

            // A click should not wait out the dwell.
            row.addEventListener('mousedown', () => clearTimeout(dwell));
        }

        // Keyboard: opening on focus keeps tabbing through the page coherent.
        row.addEventListener('focusin', () => open(row));
        row.addEventListener('focusout', () => {
            if (!row.contains(document.activeElement) && !row.classList.contains('is-pinned')) close(row);
        });
    });

    // Click pins a row open, so it survives the pointer leaving. On a touch
    // device, where there is no hover, this is the only way in.
    document.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        if (e.target.closest('.row-collapse')) return;
        const row = e.target.closest('.row');
        if (!row || !rows.includes(row)) return;

        if (row.classList.contains('is-pinned')) {
            row.classList.remove('is-pinned');
            close(row);
        } else {
            row.classList.add('is-pinned');
            open(row);
        }
    });
})();

// ===== Scroll reveals ======================================================
// Rows lift in as they come into view, staggered within each section. The
// hidden state is gated behind .js-reveal, added here, so the page is fully
// visible when this never runs. Anything already on screen is shown without
// animating, it would otherwise play out underneath the intro's reveal.

(function reveals() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Without the observer nothing is ever hidden in the first place.
    if (!('IntersectionObserver' in window)) return;

    const targets = Array.from(document.querySelectorAll(
        '.section-label, .row, .contact-main > *, .contact-links > a'));
    if (!targets.length) return;

    const STAGGER_MS = 55;
    const STAGGER_MAX = 260;
    // Fully permissive: anything with a pixel on screen gets shown. The observer
    // does the tasteful early trigger; this only has to guarantee nothing is
    // stranded invisible, at maximum scroll a row sitting in the bottom slice
    // of the viewport would never satisfy a tighter margin.

    // Stagger by position among same-parent siblings.
    const counts = new Map();
    targets.forEach(el => {
        const n = counts.get(el.parentNode) || 0;
        counts.set(el.parentNode, n + 1);
        el.style.setProperty('--reveal-delay', Math.min(n * STAGGER_MS, STAGGER_MAX) + 'ms');
        el.classList.add('reveal');
    });

    const pending = new Set(targets);
    document.documentElement.classList.add('js-reveal');

    function show(el, instant) {
        if (!pending.has(el)) return;
        pending.delete(el);
        if (instant) el.classList.add('is-instant');
        el.classList.add('is-in');
        io.unobserve(el);
        if (!pending.size) teardown();
    }

    const io = new IntersectionObserver((entries) => {
        entries.forEach(e => e.isIntersecting && show(e.target));
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });

    // Position-based fallback on scroll/resize. Redundant when the observer is
    // delivering, but it means the reveal never depends on a single mechanism ,
    // and unlike a blanket timer it won't dump every row on screen at once if
    // the visitor simply sits still for a while.
    let last = 0;
    function sweep() {
        const now = Date.now();
        if (now - last < 90) return;
        last = now;
        const limit = window.innerHeight;
        Array.from(pending).forEach(el => {
            // Only the top edge matters. Requiring the element to still be on
            // screen (r.bottom > 0) strands every row the visitor scrolled
            // straight past, jumping to a nav anchor left 11 of them
            // permanently invisible.
            const r = el.getBoundingClientRect();
            if (r.top < limit) show(el);
        });
    }

    function teardown() {
        io.disconnect();
        clearInterval(poll);
        window.removeEventListener('scroll', sweep);
        window.removeEventListener('resize', sweep);
    }

    window.addEventListener('scroll', sweep, { passive: true });
    window.addEventListener('resize', sweep, { passive: true });

    // Third mechanism, and the one that needs nothing to be fired at us: poll
    // positions until every row has been shown, then stop. Rows only appear
    // once they're genuinely in view, so this can't dump the page at once, and
    // it means a row can never be left permanently invisible if the observer
    // and the scroll events both let us down.
    const poll = setInterval(sweep, 300);

    targets.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) show(el, true);
        else io.observe(el);
    });
})();

// Contact form. The site is a static GitHub Pages deploy with no backend, so a
// validated submission hands off to the visitor's mail client with the message
// pre-composed.

const CONTACT_ADDRESS = 'laukikxpatade@gmail.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const form = document.getElementById('contact-form');
const note = document.getElementById('form-note');

function setInvalid(field, invalid) {
    field.closest('.field').classList.toggle('invalid', invalid);
}

if (form) {
    const name = form.elements.name;
    const email = form.elements.email;
    const message = form.elements.message;

    [name, email, message].forEach(field => {
        field.addEventListener('input', () => {
            setInvalid(field, false);
            note.textContent = '';
        });
    });

    form.addEventListener('submit', event => {
        event.preventDefault();

        const problems = [];

        if (!name.value.trim()) {
            problems.push({ field: name, text: 'Name is required' });
        }
        if (!EMAIL_PATTERN.test(email.value.trim())) {
            problems.push({ field: email, text: 'Enter a valid email address' });
        }
        if (!message.value.trim()) {
            problems.push({ field: message, text: 'Message is required' });
        }

        [name, email, message].forEach(field => setInvalid(field, false));

        if (problems.length) {
            problems.forEach(p => setInvalid(p.field, true));
            note.textContent = problems[0].text;
            problems[0].field.focus();
            return;
        }

        const subject = `Portfolio enquiry from ${name.value.trim()}`;
        const body = `${message.value.trim()}\n\n--\n${name.value.trim()}\n${email.value.trim()}`;

        window.location.href =
            `mailto:${CONTACT_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        note.textContent = 'Opening your mail client…';
    });
}
