/* Highlight years in running list text. */
(function () {
  // Highlight years in running list text without changing translation keys or markup.
  function highlightDates() {
    if (!window.CSS?.highlights || !window.Highlight) return;
    const dates = new Highlight();
    for (const item of document.querySelectorAll('section li')) {
      if (item.querySelector('.pub-year') || item.closest('.plain-dates')) continue;
      const nodes = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode()) {
        const node = nodes.currentNode;
        if (node.parentElement.closest('li') !== item || node.parentElement.closest('a, strong, code')) continue;
        for (const match of node.data.matchAll(/(?<![\w-])(?:19|20)\d{2}(?:\s*[-–/]\s*(?:(?:19|20)\d{2}|present))?(?!\w|-\d)/g)) {
          const range = new Range();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          dates.add(range);
        }
      }
    }
    CSS.highlights.set('calendar-years', dates);
  }
  highlightDates();
})();

// Use the last homepage edit, even when a separate BMEP update redeploys the site.
(async function updateHomepageDate() {
  const stamp = document.getElementById('home-updated');
  if (!stamp) return;
  const response = await fetch('https://api.github.com/repos/DanieleCatanzaro/danielecatanzaro.github.io/commits?path=index.html&per_page=1',
    {credentials: 'omit', referrerPolicy: 'no-referrer'});
  if (!response.ok) return;
  const [latest] = await response.json();
  const date = new Date(latest.commit.committer.date);
  const options = {timeZone: 'Europe/Brussels', day: '2-digit', month: '2-digit', year: 'numeric'};
  const iso = date.toLocaleDateString('sv-SE', options);
  if (!Number.isFinite(date.getTime()) || iso < stamp.dateTime) return;
  stamp.dateTime = iso;
  stamp.textContent = date.toLocaleDateString('en-GB', {...options, month: 'short', day: 'numeric'});
})().catch(() => { /* Keep the date supplied in the HTML when GitHub is unavailable. */ });
