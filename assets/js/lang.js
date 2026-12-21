/* Language menu.
   The page is written in English; assets/lang/*.json hold the translations, keyed by the English text.
   A text with no translation, or changed since it was translated, simply stays in English.
   In the translations <0>...</0> stands for the first element of the original text (link, bold, line break). */
(function () {
  const root = document.documentElement;
  const menu = document.getElementById('lang-menu');
  const button = menu.querySelector('button');
  const code = button.querySelector('span');
  const links = Array.from(menu.querySelectorAll('a'));
  const codes = links.map(function (link) { return link.lang; });
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const packs = {};
  let undo = [];
  let request = 0;

  function clean(text) {
    return text.replace(/\s+/g, ' ').trim();
  }

  // Rebuild a translated text with the original links, bold words and line breaks
  function build(text, parts) {
    const stack = [document.createDocumentFragment()];
    text.split(/(<\/?\d+\/?>)/).forEach(function (piece) {
      const tag = /^<(\/?)(\d+)(\/?)>$/.exec(piece);
      const top = stack[stack.length - 1];
      if (!tag) {
        if (piece) { top.append(piece); }
      } else if (tag[1]) {
        stack.pop();
      } else {
        const copy = parts[tag[2]].cloneNode(false);
        top.append(copy);
        if (!tag[3]) { stack.push(copy); }
      }
    });
    return stack[0];
  }

  // "July 12-17" or "June 29 - July 3" or "October"
  function date(text, pack) {
    const m = /^([A-Z][a-z]+)(?: (\d+)(?:th|st|nd|rd)?(?:\s*[-\u2013]\s*(?:([A-Z][a-z]+) )?(\d+))?)?$/.exec(clean(text));
    if (!m || months.indexOf(m[1]) < 0 || (m[3] && months.indexOf(m[3]) < 0)) { return null; }
    const month = function (name) { return pack.months[months.indexOf(name)]; };
    const day = function (n, name) { return (Number(n) === 1 ? pack.first : Number(n)) + pack.of + month(name); };
    if (!m[2]) { return month(m[1]); }
    if (!m[4]) { return day(m[2], m[1]); }
    if (m[3]) { return day(m[2], m[1]) + ' - ' + day(m[4], m[3]); }
    return Number(m[2]) + '-' + Number(m[4]) + pack.of + month(m[1]);
  }

  function replace(element, content) {
    const before = Array.from(element.childNodes);
    element.replaceChildren(content);
    undo.push(function () { element.replaceChildren.apply(element, before); });
  }

  function translate(element, pack) {
    if (element === menu || element.tagName === 'SCRIPT') { return; }

    const label = element.getAttribute('aria-label');
    if (label && pack.text[label]) {
      element.setAttribute('aria-label', pack.text[label]);
      undo.push(function () { element.setAttribute('aria-label', label); });
    }

    const text = clean(element.textContent);
    if (!text) {
      Array.from(element.children).forEach(function (child) { translate(child, pack); });
      return;
    }
    if (element.classList.contains('talk-date')) {
      const local = date(text, pack);
      if (local) { replace(element, local); }
      return;
    }
    const wrapper = element.children.length === 1 && clean(element.firstElementChild.textContent) === text;
    if (!wrapper && Object.hasOwn(pack.text, text)) {
      replace(element, build(pack.text[text], element.querySelectorAll('*')));
    } else {
      Array.from(element.children).forEach(function (child) { translate(child, pack); });
    }
  }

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

  function apply(lang, pack) {
    // Keep the reader at the same point of the page
    const anchor = window.scrollY > 0 && Array.from(document.querySelectorAll('section h2, section h3, section h4, section p, section li')).find(function (e) {
      const box = e.getBoundingClientRect();
      return box.height > 0 && box.bottom > 80;
    });
    const place = anchor && anchor.getBoundingClientRect().top;

    undo.reverse().forEach(function (step) { step(); });
    undo = [];
    if (pack) {
      const title = document.title;
      document.title = pack.text[clean(title)] || title;
      undo.push(function () { document.title = title; });
      translate(document.body, pack);
    }
    root.lang = lang;
    highlightDates();
    try { localStorage.setItem('bmep-language', lang); } catch (error) { /* the guide in bmep/ opens in the same language */ }
    code.textContent = lang.toUpperCase();
    button.setAttribute('aria-label', (pack ? pack.language : 'Language') + ': ' + lang.toUpperCase());
    links.forEach(function (link) {
      if (link.lang === lang) { link.setAttribute('aria-current', 'true'); }
      else { link.removeAttribute('aria-current'); }
    });

    if (anchor && anchor.isConnected) { window.scrollBy(0, anchor.getBoundingClientRect().top - place); }
    window.dispatchEvent(new Event('resize'));
  }

  function load(lang) {
    if (lang === 'en') { return Promise.resolve(null); }
    if (!packs[lang]) {
      packs[lang] = fetch('assets/lang/' + lang + '.json').then(function (answer) {
        if (!answer.ok) { throw new Error('Translation not available: ' + lang); }
        return answer.json();
      });
      packs[lang].catch(function () { delete packs[lang]; });
    }
    return packs[lang];
  }

  function show(lang) {
    const mine = ++request;
    return load(lang).then(function (pack) {
      if (mine === request) { apply(lang, pack); }
    });
  }

  function setMenu(open) {
    menu.classList.toggle('open', open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  button.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  document.addEventListener('click', function (event) {
    if (!menu.contains(event.target)) { setMenu(false); }
  });
  menu.addEventListener('focusout', function (event) {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) { setMenu(false); }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      button.focus();
    }
  });

  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) { return; }
      event.preventDefault();
      setMenu(false);
      button.focus({ preventScroll: true });
      show(link.lang).then(function () {
        const url = new URL(location.href);
        if (link.lang === 'en') { url.searchParams.delete('lang'); }
        else { url.searchParams.set('lang', link.lang); }
        history.replaceState(null, '', url);
        try { localStorage.setItem('lang', link.lang); } catch (error) { /* private browsing */ }
      }).catch(function (error) { console.warn(error); });
    });
  });

  // The address (?lang=fr) comes first, then the last choice of the visitor, then English
  let first = new URLSearchParams(location.search).get('lang');
  if (codes.indexOf(first) < 0) {
    try { first = localStorage.getItem('lang'); } catch (error) { first = null; }
  }
  if (codes.indexOf(first) > 0) { show(first).catch(function (error) { console.warn(error); }); }
})();
