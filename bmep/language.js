(() => {
  "use strict";
  const selector = document.getElementById("language");
  const code = document.getElementById("languageCode");
  const notice = document.getElementById("translationNotice");
  const languages = ["it","fr","es"];
  const originalTitle = document.title;
  const messages = [
    "Traduzione automatica dall’inglese. Per il testo di riferimento seleziona English.",
    "Traduction automatique de l’anglais. Sélectionnez English pour consulter l’original.",
    "Traducción automática del inglés. Selecciona English para consultar el original."
  ];
  const dictionary = window.bmeTranslations;
  const originals = new WeakMap();
  const skip = "math,style,script,pre,code,#refs,.citation,[rel=license],[translate=no]";
  const attrs = ["aria-label","title"];
  let locale = -1;

  // Dynamic laboratory output uses these fragments around unchanged numerical values.
  const phrases = [
    ["Leaf ","Foglia ","Feuille ","Hoja "],
    ["Entropy ","Entropia ","Entropie ","Entropía "],
    ["All rows ","Tutte le righe ","Toutes les lignes ","Todas las filas "],
    [", start",", partenza",", départ",", inicio"],
    [", weight ",", peso ",", poids ",", peso "],
    [" leaves · Kraft "," foglie · Kraft "," feuilles · Kraft "," hojas · Kraft "],
    ["holds","verificata","vérifiée","verificada"],
    ["fails","violata","violée","incumplida"],
    ["minimum strong triangle slack","scarto minimo delle triangolari forti","marge minimale des inégalités triangulaires fortes","holgura mínima de las desigualdades triangulares fuertes"],
    [" cherries · H"," ciliegie · H"," cerises · H"," cerezas · H"],
    ["total entropy","entropia totale","entropie totale","entropía total"],
    ["Compatible traversal","Ordine compatibile","Ordre compatible","Orden compatible"],
    ["Tour length","Lunghezza del ciclo","Longueur du cycle","Longitud del ciclo"],
    [" edges"," archi"," arêtes"," aristas"],
    ["Selected weight","Peso selezionato","Poids sélectionné","Peso seleccionado"],
    ["other pairs","altre coppie","autres paires","otros pares"],
    ["optimum","ottimo","optimum","óptimo"],
    ["This tree is optimal for d₁₂ in","Albero ottimo per d₁₂ in","Arbre optimal pour d₁₂ dans","Árbol óptimo para d₁₂ en"],
    ["AB | CD is uniquely optimal.","AB | CD è l’unico ottimo.","AB | CD est le seul optimum.","AB | CD es el único óptimo."],
    ["AC | BD and AD | BC share the minimum.","AC | BD e AD | BC sono entrambi ottimi.","AC | BD et AD | BC sont optimaux.","AC | BD y AD | BC son óptimos."],
    ["All three trees are optimal.","Tutti e tre gli alberi sono ottimi.","Les trois arbres sont optimaux.","Los tres árboles son óptimos."],
    ["Cross-group distance","Distanza tra gruppi","Distance entre groupes","Distancia entre grupos"],
    ["Distance between taxa ","Distanza tra i taxa ","Distance entre les taxons ","Distancia entre los taxones "],
    ["Cherries ","Ciliegie ","Cerises ","Cerezas "],
    [", middle leaf ",", foglia centrale ",", feuille centrale ",", hoja central "],
    ["The highlighted path from 1 to 2 has ","Il cammino evidenziato da 1 a 2 ha ","Le chemin indiqué de 1 à 2 comporte ","El camino resaltado de 1 a 2 tiene "],
    [" and "," e "," et "," y "]
  ];
  function translate(source) {
    if (locale < 0 || !/[a-z]{2}/i.test(source)) return source;
    const key = source.trim().replace(/\s+/g," ");
    const entry = dictionary[key];
    if (Array.isArray(entry)) return source.replace(source.trim(),()=>entry[locale]);
    if (key.startsWith("This tree is optimal, together")) {
      const count = +key.match(/\d+/)[0]+1;
      return ["Alberi ottimi, incluso questo","Arbres optimaux, dont celui-ci","Árboles óptimos, incluido este"][locale]+" · "+count;
    }
    if (key.startsWith("This tree is ") && !key.startsWith("This tree is optimal for ")) {
      const gap = key.match(/[\d.]+%/);
      return gap ? ["Scarto dall’ottimo","Écart à l’optimum","Brecha respecto al óptimo"][locale]+" · "+gap[0]
        : ["L’albero supera l’ottimo di lunghezza zero.","L’arbre dépasse l’optimum de longueur nulle.","El árbol supera el óptimo de longitud cero."][locale];
    }
    if (!/\d/.test(source)) return source;
    for (const row of phrases) source = source.replaceAll(row[0], row[locale+1]);
    return source;
  }
  function apply(node) {
    const isText = node.nodeType === Node.TEXT_NODE;
    const el = isText ? node.parentElement : node;
    if (!el || el.nodeType !== Node.ELEMENT_NODE || el.closest(skip)) return;
    if (isText) {
      if (!originals.has(node)) originals.set(node,node.data);
      const next = translate(originals.get(node));
      if (node.data !== next) node.data = next;
      return;
    }
    for (const name of attrs) {
      const attr = el.getAttributeNode(name);
      if (!attr) continue;
      const saved = originals.get(attr);
      const original = saved && saved.last === attr.value ? saved.original : attr.value;
      const last = translate(original);
      originals.set(attr,{original,last});
      if (attr.value !== last) attr.value = last;
    }
    for (const child of el.childNodes) apply(child);
  }
  const observer = new MutationObserver(records=>{
    if (locale < 0) return;
    for (const r of records) {
      if (r.type === "attributes") apply(r.target);
      else for (const node of r.addedNodes) apply(node);
    }
  });
  function choose(lang) {
    observer.disconnect();
    locale = languages.indexOf(lang);
    if (locale < 0) lang = "en";
    selector.value = lang;
    code.textContent = lang.toUpperCase();
    selector.title = selector.ariaLabel = ["Lingua","Langue","Idioma"][locale] || "Language";
    document.documentElement.lang = lang;
    document.title = translate(originalTitle);
    notice.hidden = locale < 0;
    notice.textContent = messages[locale] || "";
    apply(document.body);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:attrs});
  }
  let preferred;
  try { preferred = localStorage.getItem("bmep-language"); } catch {}
  choose(preferred);
  selector.addEventListener("change",()=>{
    choose(selector.value);
    try { localStorage.setItem("bmep-language",selector.value); } catch {}
  });
})();
