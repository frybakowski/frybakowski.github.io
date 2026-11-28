(function () {
  var toggle = document.querySelector('.nav__toggle');
  var links = document.getElementById('nav-links');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    links.classList.toggle('is-open', open);
  }

  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });

  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });

  var copyBtn = document.querySelector('[data-copy]');
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(copyBtn.dataset.copy).then(function () {
        copyBtn.textContent = copyBtn.dataset.copied;
        setTimeout(function () { copyBtn.textContent = copyBtn.dataset.label; }, 2000);
      });
    });
  }

  // keep the current section when switching language
  var langSwitch = document.querySelector('[data-lang-switch]');
  if (langSwitch) {
    langSwitch.addEventListener('click', function () {
      langSwitch.hash = location.hash;
    });
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // scroll progress bar in the nav
  var bar = document.getElementById('nav-progress');
  var ticking = false;
  function updateProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  updateProgress();

  // cursor spotlight on cards
  document.addEventListener('pointermove', function (e) {
    var card = e.target.closest && e.target.closest('.card');
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  // highlight the nav link of the section in view
  if ('IntersectionObserver' in window) {
    var navLinks = {};
    links.querySelectorAll('a[href*="#"]').forEach(function (a) {
      navLinks[a.getAttribute('href').split('#')[1]] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = navLinks[entry.target.id];
        if (link) link.classList.toggle('is-active', entry.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navLinks).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  // count up the numbers in stats
  function countUp(el) {
    var m = el.textContent.match(/^(\d+)(.*)$/);
    if (!m || reduced) return;
    var target = parseInt(m[1], 10);
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / 900, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + m[2];
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = '0' + m[2];
    requestAnimationFrame(step);
  }

  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        entry.target.querySelectorAll('[data-count]').forEach(countUp);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  items.forEach(function (el) { observer.observe(el); });
})();
