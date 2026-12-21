/* Light and dark theme for the homepage and the BMEP guide.
   Loaded first in <head>, so the saved choice applies before the page is drawn,
   and independent of every other script, so the button always works. */
(function () {
  var root = document.documentElement, light = false;
  try { light = localStorage.getItem('bmep-light') === 'yes'; } catch (e) {}
  function apply(v) {
    root.setAttribute('data-theme', v ? 'light' : 'dark');
    root.classList.toggle('light', v);
  }
  apply(light);
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest || !t.closest('#theme')) return;
    var v = !root.classList.contains('light');
    apply(v);
    try { localStorage.setItem('bmep-light', v ? 'yes' : 'no'); } catch (e2) {}
  });
})();
