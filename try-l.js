// packages/core/languages.js
var CEFR = ["new", "a1", "a2", "b1", "b2", "c1", "c2"];
var HSK = ["new", "hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6", "advanced"];
var LANGUAGES = {
  zh: {
    name: "Chinese",
    nativeName: "\u4E2D\u6587",
    from: "en",
    speech: "zh-CN",
    ocr: ["zh-Hans", "en-US"],
    script: "cjk",
    levels: HSK,
    exercises: ["choice", "listen", "build", "pinyin"],
    joiner: "\u3001",
    reading: "pinyin with tone marks",
    rules: [
      "- Mandarin, in Simplified characters. The pinyin fields hold pinyin with tone marks.",
      '- Choice can also ask about pinyin. A fourth kind, "pinyin": type the pinyin of `say`, a word or two, using only known or just-taught words.'
    ].join("\n"),
    placement: "bank",
    sample: "\u6211\u6BCF\u5929\u65E9\u4E0A\u559D\u4E00\u676F\u5496\u5561\uFF0C\u7136\u540E\u5750\u5730\u94C1\u53BB\u4E0A\u73ED\u3002\u5468\u672B\u6211\u559C\u6B22\u8DDF\u670B\u53CB\u4E00\u8D77\u770B\u7535\u5F71\u3002"
  },
  de: {
    name: "German",
    nativeName: "Deutsch",
    from: "en",
    speech: "de-DE",
    ocr: ["de-DE", "en-US"],
    script: "spaced",
    levels: CEFR,
    exercises: ["choice", "listen", "build"],
    joiner: ", ",
    reading: "for a noun, its article and plural; otherwise empty",
    rules: [
      '- Standard German spelling, nouns capitalized. For a noun, the pinyin field holds its article and plural ("der Tisch \xB7 die Tische"; "das Wochenende \xB7 die Wochenenden"); for other words leave it empty.',
      "- Teach gender with every noun. Teach case, verb position or separable verbs when the phrase turns on them. A choice exercise on der, die or das is a good one for a noun.",
      '- Never use the "pinyin" kind. Build tiles are German words, in order.'
    ].join("\n"),
    placement: "dict",
    sample: "Jeden Morgen trinke ich einen Kaffee und fahre dann mit der U-Bahn zur Arbeit. Am Wochenende gehe ich gern mit Freunden ins Kino."
  },
  // English for Chinese speakers (decided 2026-12-03): the first language taught from a language
  // other than English. Meanings, lessons and the interface are in Chinese.
  en: {
    name: "English",
    nativeName: "English",
    from: "zh",
    speech: "en-US",
    ocr: ["en-US", "zh-Hans"],
    script: "spaced",
    levels: CEFR,
    exercises: ["choice", "listen", "build"],
    joiner: ", ",
    reading: "the word's pronunciation in IPA between slashes (/\u02C8\xE6pl/)",
    rules: [
      "- The learner is a Chinese speaker. Write every meaning, translation, note, exercise prompt, explanation and any option that isn't English in Simplified Chinese.",
      "- Standard American spelling. The pinyin field holds the IPA pronunciation between slashes.",
      "- Teach what Chinese speakers find hard when the phrase turns on it: articles (a, an, the), plural -s, verb tense and agreement, prepositions, and word order in questions. Teach a phrasal verb or collocation as one phrase.",
      '- Never use the "pinyin" kind. Build tiles are English words, in order.'
    ].join("\n"),
    placement: "dict",
    sample: "Every morning I drink a cup of coffee, then take the subway to work. On weekends I like to watch movies with my friends."
  }
};
var LANGUAGE_CODES = Object.keys(LANGUAGES);
var languageOf = (code) => LANGUAGES[code] ?? LANGUAGES.zh;
var LEVEL_TARGET = {
  new: 200,
  hsk1: 300,
  hsk2: 800,
  hsk3: 1500,
  hsk4: 3e3,
  hsk5: 6e3,
  hsk6: 12e3,
  advanced: 25e3,
  a1: 500,
  a2: 1e3,
  b1: 2e3,
  b2: 4e3,
  c1: 8e3,
  c2: 15e3
};

// packages/core/instant.js
var HAN = /[\u3400-\u9fff]/;
var MAX_WORD = 4;
function segment(text, dict) {
  const out = [];
  const chars = [...text];
  for (let i = 0; i < chars.length; ) {
    if (!HAN.test(chars[i])) {
      i++;
      continue;
    }
    let len = Math.min(MAX_WORD, chars.length - i);
    while (len > 1 && !dict.words[chars.slice(i, i + len).join("")]) len--;
    const w = chars.slice(i, i + len).join("");
    if (dict.words[w]) out.push(w);
    i += len;
  }
  return out;
}
function englishKeys(word) {
  const w = word.toLowerCase().replace(/[’']s$/, "");
  const keys = [w];
  if (w.endsWith("ies")) keys.push(`${w.slice(0, -3)}y`);
  if (w.endsWith("es")) keys.push(w.slice(0, -2));
  if (w.endsWith("s") && !w.endsWith("ss")) keys.push(w.slice(0, -1));
  if (w.endsWith("ing")) keys.push(w.slice(0, -3), `${w.slice(0, -3)}e`);
  if (w.endsWith("ed")) keys.push(w.slice(0, -2), w.slice(0, -1));
  return keys;
}
var ZH_STOP = new Set(
  "\u7684\u4E86\u662F\u6211\u4F60\u4ED6\u5979\u5B83\u4EEC\u5728\u6709\u4E0D\u8FD9\u90A3\u5C31\u4E5F\u90FD\u548C\u5417\u5427\u5462\u554A\u4E00\u4E2A".split("").concat(["\u6211\u4EEC", "\u4F60\u4EEC", "\u4ED6\u4EEC", "\u4EC0\u4E48", "\u6CA1\u6709", "\u4E00\u4E2A", "\u8FD9\u4E2A", "\u90A3\u4E2A"])
);
var NO_RANK = 6e4;
var card = (dict, w, from) => {
  const [reading, meaning, rank = NO_RANK, pos] = dict.words[w];
  const c2 = { word: w, reading: String(reading), meaning: String(meaning), rank: Number(rank) || NO_RANK, from };
  if (pos) c2.pos = String(pos);
  return c2;
};
function spacedWord(token, dict) {
  for (const t of [token, token.toLowerCase(), token[0].toUpperCase() + token.slice(1)]) {
    if (dict.words[t]) return t;
    const lemma = dict.forms?.[t];
    if (lemma && dict.words[lemma]) return lemma;
  }
  return null;
}
function fromChinese(text, dict, stop) {
  return segment(text, { words: dict.en }).filter((w) => !stop.has(w) && dict.words[dict.en[w]]).map((w) => [w, dict.en[w]]);
}
function fromEnglish(text, dict, stop) {
  const out = [];
  for (const m of text.matchAll(/[A-Za-z][A-Za-z'’-]*/g)) {
    const token = m[0];
    if (stop.has(token.toLowerCase())) continue;
    const key2 = englishKeys(token).find((k) => dict.en[k] && !stop.has(k));
    if (key2 && dict.words[dict.en[key2]]) out.push([token, dict.en[key2]]);
  }
  return out;
}
function instantCards(text, dict, { level = "hsk1", known = /* @__PURE__ */ new Set(), max = 3 } = {}) {
  const target = LEVEL_TARGET[level] ?? LEVEL_TARGET.hsk1;
  const found = /* @__PURE__ */ new Map();
  const stop = new Set(dict.enStop);
  const add = (w, from) => {
    if (!found.has(w)) found.set(w, card(dict, w, from));
  };
  const [learning, learner] = dict.pair.split("-");
  const cjk = languageOf(learning).script === "cjk";
  const fromOwn = (t) => learner === "zh" ? fromChinese(t, dict, stop) : fromEnglish(t, dict, stop);
  if (cjk) {
    for (const w of segment(text, dict)) if (!ZH_STOP.has(w)) add(w, w);
    for (const [token, w] of fromEnglish(text, dict, stop)) if (!ZH_STOP.has(w)) add(w, token);
  } else {
    const own = new Set((dict.stop ?? []).map((w) => w.toLowerCase()));
    const tokens = [...text.matchAll(new RegExp("\\p{Script=Latin}[\\p{Script=Latin}'\u2019-]*", "gu"))].map((m) => m[0]);
    const native = tokens.filter((t) => t.length > 1 && !own.has(t.toLowerCase())).map((t) => [t, spacedWord(t, dict)]);
    const theirs = fromOwn(text);
    const nativeHits = native.filter(([, w]) => w).length;
    if (nativeHits >= theirs.length) {
      for (const [token, w] of native) if (w && !own.has(w.toLowerCase())) add(w, token);
    } else {
      for (const [token, w] of theirs) add(w, token);
    }
  }
  const grammar = (c2) => stop.has(c2.meaning.split(/[;,(]/)[0].trim().toLowerCase().replace(/^to /, "")) ? 0.8 : 0;
  const score = (c2) => {
    const distance = Math.abs(Math.log(c2.rank) - Math.log(target)) + grammar(c2);
    const short = cjk && [...c2.word].length === 1 ? 0.6 : 0;
    const tooEasy = c2.rank < target / 8 ? 1 : 0;
    return distance + short + tooEasy;
  };
  return [...found.values()].filter((c2) => !known.has(c2.word)).map((c2, i) => ({ c: c2, s: score(c2), i })).sort((a, b) => a.s - b.s || a.i - b.i).slice(0, max).map(({ c: c2 }) => c2);
}

// apps/extension/src/icons.js
var p = (d) => ["path", { d }];
var c = (cx, cy, r) => ["circle", { cx, cy, r }];
var ICONS = {
  audio: [p("M4 9.5h3.5L12 5.5v13l-4.5-4H4z"), p("M15.5 9a4 4 0 0 1 0 6"), p("M18 6.5a7.5 7.5 0 0 1 0 11")],
  gem: [p("M7 4h10l4 5-9 11L3 9z"), p("M3 9h18"), p("M9.5 4 8 9l4 11 4-11-1.5-5")],
  flame: [
    p(
      "M12 21c-4 0-7-2.8-7-6.6 0-3.2 2.2-5.3 3.6-7 .4 1.7 1.3 2.9 2.4 3.4C11 7.6 12.4 5 14.6 3c.2 3.1 4.4 5.6 4.4 11.4C19 18.2 16 21 12 21z"
    ),
    p("M12 21c-1.7 0-3-1.2-3-3 0-1.6 1.2-2.6 2-3.6.7 1.2 1.8 1.4 2.4 1 .9 1 1.6 1.7 1.6 2.6 0 1.8-1.3 3-3 3z")
  ],
  close: [p("M6 6l12 12"), p("M18 6 6 18")],
  check: [p("M4.5 12.5l5 5 10-11")],
  friends: [
    c(9, 8, 3.5),
    p("M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"),
    p("M16 4.8a3.3 3.3 0 0 1 0 6.4"),
    p("M18 14.8c2 .7 3.2 2.4 3.5 5.2")
  ],
  league: [
    p("M7 4h10v5a5 5 0 0 1-10 0z"),
    p("M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11"),
    p("M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"),
    p("M12 14v3"),
    p("M8 20h8l-1-3H9z")
  ],
  // Two sliders (the old rayed cog read as a sun).
  settings: [p("M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"), c(15, 7.5, 2.2), c(9, 16.5, 2.2)],
  xp: [p("M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6-4.5-4.1 6-.7z")],
  // Shells are the currency you earn (2026-12-03: gems became the league tiers).
  shell: [
    p("M12 20.5 5 16.3C3.6 14 3.3 11.2 4.2 8.9 5.6 5.6 8.6 3.5 12 3.5s6.4 2.1 7.8 5.4c.9 2.3.6 5.1-.8 7.4z"),
    p("M12 20.3V6.5M12 20.2 8 7.4M12 20.2l4-12.8M12 20.1 5 10.4M12 20.1l7-9.7")
  ],
  jar: [
    p("M8 3.5h8v3H8z"),
    p("M8.5 6.5C8.5 8 5 9 5 12.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5.5C19 9 15.5 8 15.5 6.5"),
    c(10, 15.5, 1.4),
    c(14.2, 14.2, 1.4),
    c(12.6, 17.6, 1.2)
  ],
  freeze: [p("M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"), p("M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5")],
  chest: [p("M3.5 10h17v9.5h-17z"), p("M3.5 10a4.5 4.5 0 0 1 4.5-4.5h8a4.5 4.5 0 0 1 4.5 4.5"), p("M10.5 10v3.5h3V10")],
  home: [p("M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z")],
  review: [p("M5 4.5h11.5a2.5 2.5 0 0 1 2.5 2.5v12.5H7.5A2.5 2.5 0 0 1 5 17z"), p("M5 17a2.5 2.5 0 0 1 2.5-2.5H19"), p("M9 8.5h6")],
  trash: [p("M4.5 7h15"), p("M9.5 7V4.5h5V7"), p("M6.5 7l1 13h9l1-13")],
  plus: [p("M12 5v14M5 12h14")],
  "arrow-right": [p("M5 12h14"), p("M13 6l6 6-6 6")],
  "arrow-left": [p("M19 12H5"), p("M11 6l-6 6 6 6")],
  enter: [p("M19 5v7a3 3 0 0 1-3 3H6"), p("M10 11l-4 4 4 4")],
  lock: [p("M6 11h12v9.5H6z"), p("M8.5 11V8a3.5 3.5 0 0 1 7 0v3")],
  info: [c(12, 12, 9), p("M12 11v5.5"), p("M12 7.6v.2")],
  warning: [p("M12 3.5 21.5 20h-19z"), p("M12 10v4.5"), p("M12 17.3v.2")],
  refresh: [p("M19.5 8A8 8 0 1 0 20 13"), p("M20 3.5V8h-4.5")],
  share: [c(17.5, 5.5, 2.5), c(6.5, 12, 2.5), c(17.5, 18.5, 2.5), p("M8.7 10.8l6.6-4M8.7 13.2l6.6 4")]
};
var NS = "http://www.w3.org/2000/svg";
function icon(name, { label = "", size = 20, className = "icon" } = {}) {
  const shapes = ICONS[name];
  if (!shapes) throw new Error(`No icon named ${name}`);
  const svg = document.createElementNS(NS, "svg");
  const attrs = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 2,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    class: className,
    focusable: "false"
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, String(v));
  if (label) {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
  } else svg.setAttribute("aria-hidden", "true");
  for (const [tag, a] of shapes) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(a)) el.setAttribute(k, String(v));
    svg.append(el);
  }
  return svg;
}

// apps/site/src/try-l.js
var HAN2 = /[㐀-鿿]/;
var GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|ist|nicht|wir|ich|sind|im|am|ein|eine)\b/i;
var DEFAULT = "\u5468\u672B\u6211\u4EEC\u53BB\u516C\u56ED\u6563\u6B65\u5427\u3002";
var VOICE = { zh: "zh-CN", de: "de-DE" };
var NAME = { zh: "Chinese", de: "German" };
var dicts = {};
var loadDict = (lang) => dicts[lang] ??= fetch(`dict/${lang}-en.json`).then((r) => r.ok ? r.json() : Promise.reject(new Error(r.status)));
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}
var key = document.getElementById("press-l");
var lastBlock = null;
var BLOCKS = "p, li, h1, h2, h3, figcaption, blockquote, .moment-sent, .pm-text";
var remember = (e) => {
  const el = (
    /** @type {Element} */
    e.target
  );
  if (!(el instanceof Element) || el.closest("#press-l, .try-card, form, nav")) return;
  const block = el.closest(BLOCKS);
  if (block && block.textContent.trim()) lastBlock = block;
};
addEventListener("pointermove", remember, { passive: true });
addEventListener("pointerdown", remember, { passive: true });
function pick() {
  const sel = String(getSelection() || "").trim();
  if (sel && !key.contains(getSelection().anchorNode)) return { text: sel, from: "your selection" };
  if (lastBlock) return { text: lastBlock.textContent.replace(/\s+/g, " ").trim(), from: "the sentence you were on" };
  return { text: DEFAULT, from: "the example above" };
}
var languageOf2 = (text) => HAN2.test(text) ? "zh" : GERMAN.test(text) ? "de" : null;
var card2 = null;
var opener = null;
function close() {
  card2?.remove();
  card2 = null;
  speechSynthesis?.cancel?.();
  opener?.focus({ preventScroll: true });
}
function speak(word, lang) {
  if (!globalThis.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = VOICE[lang];
  speechSynthesis.speak(u);
}
async function show(text, from, lang) {
  close();
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : key;
  const body = h("div", { class: "tc-body" }, h("p", { class: "tc-loading" }, "Looking it up on your device\u2026"));
  card2 = h(
    "div",
    { class: "try-card", role: "dialog", "aria-modal": "false", "aria-label": "Seaglass instant card" },
    h(
      "div",
      { class: "tc-top" },
      h("span", { class: "tc-brand" }, "Seaglass"),
      h("button", { class: "tc-x", type: "button", "aria-label": "Close", onclick: close }, "\xD7")
    ),
    h(
      "p",
      { class: "tc-from" },
      `From ${from}: `,
      h("span", { lang: languageOf2(text) ? VOICE[languageOf2(text)] : null }, text.length > 140 ? `${text.slice(0, 140)}\u2026` : text)
    ),
    body
  );
  document.body.append(card2);
  card2.querySelector(".tc-x").focus({ preventScroll: true });
  try {
    const cards = instantCards(text.slice(0, 1e3), await loadDict(lang), { level: lang === "zh" ? "hsk1" : "a1" });
    if (!card2) return;
    const english = !languageOf2(text);
    const toggle = english && h(
      "div",
      { class: "tc-langs", role: "group", "aria-label": "Show the word in" },
      ["zh", "de"].map(
        (l) => h(
          "button",
          { type: "button", class: "tc-lang", "aria-pressed": String(l === lang), onclick: () => show(text, from, l) },
          NAME[l]
        )
      )
    );
    if (!cards.length) {
      body.replaceChildren(
        ...[h("p", {}, "No word to teach in that one. Point at another sentence, or select a word, and press L again."), toggle].filter(
          Boolean
        )
      );
      return;
    }
    const draw = (c2) => body.replaceChildren(
      ...[
        toggle,
        h(
          "div",
          { class: "tc-word-row" },
          h("span", { class: "tc-word", lang: VOICE[lang] }, c2.word),
          h(
            "button",
            { class: "tc-say", type: "button", "aria-label": `Hear ${c2.word}`, onclick: () => speak(c2.word, lang) },
            icon("audio", { size: 18 })
          )
        ),
        c2.reading && h("p", { class: "tc-reading", lang: lang === "de" ? "de" : null }, c2.reading),
        h("p", { class: "tc-mean" }, c2.meaning),
        c2.from !== c2.word && h("p", { class: "tc-src" }, `From \u201C${c2.from}\u201D`),
        cards.length > 1 && h(
          "div",
          { class: "tc-also", "aria-label": "Also in it" },
          cards.filter((x) => x !== c2).map(
            (x) => h(
              "button",
              { type: "button", class: "tc-chip", onclick: () => draw(x) },
              h("span", { lang: VOICE[lang] }, x.word),
              " ",
              x.meaning.split(";")[0]
            )
          )
        ),
        h(
          "p",
          { class: "tc-cta" },
          "That was the instant card, made in your browser. ",
          h("a", { href: "#waitlist", onclick: close }, "Sign up for the beta"),
          " for the lessons."
        )
      ].filter((x) => x instanceof Node)
    );
    draw(cards[0]);
  } catch {
    if (card2) body.replaceChildren(h("p", {}, "The dictionary didn\u2019t load. Check your connection and press L again."));
  }
}
function press() {
  const { text, from } = pick();
  key.classList.add("pressed");
  setTimeout(() => key.classList.remove("pressed"), 160);
  show(text, from, languageOf2(text) ?? "zh");
}
key.addEventListener("click", press);
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && card2) return close();
  if (e.key.toLowerCase() !== "l" || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const t = (
    /** @type {HTMLElement} */
    e.target
  );
  if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
  e.preventDefault();
  press();
});
document.addEventListener("click", (e) => {
  const t = (
    /** @type {Node} */
    e.target
  );
  if (card2 && t.isConnected && !card2.contains(t) && !key.contains(t)) close();
});
