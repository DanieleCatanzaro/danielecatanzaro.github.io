(function () {
  var root = document.documentElement;
  function stored() { try { return localStorage.getItem('bmep-light') === 'yes'; } catch (e) { return false; } }
  function apply(v) {
    root.setAttribute('data-theme', v ? 'light' : 'dark'); root.classList.toggle('light', v);
    // Tell Safari the page colour, for the status-bar area.
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = v ? '#ebe6dc' : '#0b1018';
    // Forbid Safari's automatic darkening of the light theme.
    var cs = document.querySelector('meta[name="color-scheme"]');
    if (!cs) { cs = document.createElement('meta'); cs.name = 'color-scheme'; document.head.appendChild(cs); }
    cs.content = v ? 'only light' : 'dark';
    root.style.colorScheme = v ? 'only light' : 'dark';
  }
  apply(stored());
  // A page restored by the Back button keeps its old state: read the choice again.
  window.addEventListener('pageshow', function () { apply(stored()); });
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#theme')) return;
    var v = !root.classList.contains('light'); apply(v);
    try { localStorage.setItem('bmep-light', v ? 'yes' : 'no'); } catch (e2) {}
    // Win over any other handler, such as a copy of an older script still in the cache.
    setTimeout(function () { apply(v); }, 0);
  }, true);
})();
