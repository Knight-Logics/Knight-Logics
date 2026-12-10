/* Knight Logics media helpers.
   1) Lazy autoplay for muted loop previews:
      <video muted loop playsinline preload="none" poster="..." data-kl-lazyplay> ... </video>
      Plays only while on screen; skipped for reduced-motion and Save-Data users (poster stays).
   2) Click-to-load YouTube embeds:
      <div class="kl-yt" data-yt-id="VIDEO_ID" data-yt-title="..."><button type="button">poster...</button></div>
      The YouTube player (and its cookies/JS) only loads after the visitor presses play. */
(function () {
    /* 3) perf 2026-12-02 (Claude): below-fold media that would otherwise download with the page.
          <video data-poster="..."> gets its poster, and [data-kl-defer-bg] gets .kl-bg-ready (which re-enables its CSS
          background), once it is within ~800px of the viewport. Without IntersectionObserver both apply at once. */
    var deferred = document.querySelectorAll('video[data-poster], [data-kl-defer-bg]');
    function reveal(el) {
        if (el.hasAttribute('data-poster')) { el.setAttribute('poster', el.getAttribute('data-poster')); el.removeAttribute('data-poster'); }
        if (el.hasAttribute('data-kl-defer-bg')) el.classList.add('kl-bg-ready');
    }
    if (deferred.length) {
        if ('IntersectionObserver' in window) {
            var near = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); near.unobserve(e.target); } });
            }, { rootMargin: '800px 0px' });
            Array.prototype.forEach.call(deferred, function (el) {
                // display:none elements never intersect; fine, they are not shown
                near.observe(el);
            });
        } else {
            Array.prototype.forEach.call(deferred, reveal);
        }
    }

    /* 4) WebKit 2026-12-06 fix: defer native <video controls> on preload="none" explainers until finite duration is known
          to prevent Safari/WebKit modern-media-controls RangeError ("Temporal.Duration properties must be finite"). */
    function enableSafeControls(v) {
        if (!v || v.controls) return;
        if (v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0) {
            v.controls = true;
            return;
        }
        var onMeta = function () {
            if (Number.isFinite(v.duration) && v.duration > 0) {
                v.controls = true;
                v.removeEventListener('loadedmetadata', onMeta);
                v.removeEventListener('durationchange', onMeta);
            }
        };
        v.addEventListener('loadedmetadata', onMeta);
        v.addEventListener('durationchange', onMeta);
    }
    function startExplainer(stage) {
        if (!stage) return;
        var v = stage.querySelector('video[data-kl-controls="1"]');
        if (!v) return;
        reveal(v);
        stage.classList.add('is-playing');
        v.preload = 'auto';
        enableSafeControls(v);
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
    }
    document.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest && e.target.closest('.kl-explainer__play');
        if (btn) {
            e.preventDefault();
            startExplainer(btn.closest('.kl-explainer__stage'));
            return;
        }
        var vid = e.target && e.target.closest && e.target.closest('video[data-kl-controls="1"]');
        if (vid && !vid.controls) {
            startExplainer(vid.closest('.kl-explainer__stage'));
        }
    });
})();
(function () {
    var vids = document.querySelectorAll('video[data-kl-lazyplay]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    /* perf 2026-12-02: on pages with the wake script (html.kl-awake / kl:wake event) the previews start after the
       visitor's first interaction or 6 s after load; elsewhere they start at once as before. */
    function startLazyPlay() {
    if (vids.length && !reduce && !saveData && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                var v = e.target;
                if (e.isIntersecting) {
                    if (v.preload === 'none') v.preload = 'auto';
                    var p = v.play();
                    if (p && p.catch) p.catch(function () {});
                } else if (!v.paused) {
                    v.pause();
                }
            });
        }, { rootMargin: '200px 0px', threshold: 0.15 });
        Array.prototype.forEach.call(vids, function (v) {
            v.muted = true;
            v.setAttribute('muted', '');
            io.observe(v);
        });
    }
    }
    if (typeof window.klLoadTags === 'function' && !document.documentElement.classList.contains('kl-awake')) {
        document.addEventListener('kl:wake', startLazyPlay, { once: true });
    } else {
        startLazyPlay();
    }

    if (!document.querySelector('.kl-yt[data-yt-id]')) return;
    var warmed = false;
    function warm() {
        if (warmed) return;
        warmed = true;
        ['https://www.youtube-nocookie.com', 'https://i.ytimg.com', 'https://www.google.com'].forEach(function (h) {
            var l = document.createElement('link');
            l.rel = 'preconnect';
            l.href = h;
            l.crossOrigin = '';
            document.head.appendChild(l);
        });
    }
    function play(btn) {
        var box = btn.parentNode;
        var id = box && box.getAttribute('data-yt-id');
        if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return;
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
        f.title = box.getAttribute('data-yt-title') || 'YouTube video';
        f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
        f.setAttribute('allowfullscreen', '');
        f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        box.replaceChild(f, btn);
        box.classList.add('is-playing');
        if (f.focus) f.focus();
    }
    document.addEventListener('pointerover', function (e) {
        if (e.target.closest && e.target.closest('.kl-yt')) warm();
    }, { passive: true });
    document.addEventListener('focusin', function (e) {
        if (e.target.closest && e.target.closest('.kl-yt')) warm();
    });
    document.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('.kl-yt > button');
        if (btn) { e.preventDefault(); play(btn); }
    });
})();
