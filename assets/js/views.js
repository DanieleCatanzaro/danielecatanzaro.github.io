// Read only public page counts. Keep the dash if statistics are unavailable.
(async function showViews() {
  const panel = document.querySelector('.view-counts');
  const tracker = document.querySelector('script[data-goatcounter]');
  if (!panel || !tracker) return;
  const guide = panel.querySelector('[data-guide]');
  const here = location.pathname.replace(/\/index\.html$/, '/');
  const paths = guide ? [...new Set(Array.from(document.querySelectorAll('#chapters a'), a => a.pathname))] : [here];
  if (!paths.includes(here)) return;

  async function views(path) {
    const url = new URL('/counter/' + encodeURIComponent(path) + '.json', tracker.dataset.goatcounter);
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer'});
    // GoatCounter returns JSON with count "0" and HTTP 404 for an unseen page.
    if (!response.ok && response.status !== 404) throw new Error('Public counters unavailable');
    const raw = String((await response.json()).count);
    const digits = raw.replace(/[\s,.'’]/g, '');
    if (!/^\d+$/.test(digits)) throw new Error('Invalid counter');
    return Number(digits);
  }

  function display(element, count) {
    element.textContent = count.toLocaleString('en-US');
    element.removeAttribute('title');
  }

  // The homepage is served under two distinct paths in GoatCounter.
  // Leave the verified lower bound in place if either request fails.
  if (!guide && here === '/') {
    const counts = await Promise.all(['/', '/index.html'].map(views));
    display(panel.querySelector('[data-page]'), counts[0] + counts[1]);
    return;
  }
  const first = await views(here);
  display(panel.querySelector('[data-page]'), first);
  if (!guide) return;
  const others = await Promise.all(paths.filter(path => path !== here).map(views));
  display(guide, others.reduce((sum, n) => sum + n, first));
})().catch(() => { /* Keep unavailable counts marked with a dash. */ });
