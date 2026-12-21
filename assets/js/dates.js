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
