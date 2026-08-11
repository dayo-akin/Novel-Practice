// Local, deterministic multiple-choice question generator.
// No APIs, no network calls — everything runs in the browser.
//
// Approach: split the pasted content into sentences, identify the most
// informative terms in each sentence, then build three kinds of questions:
//   1. Fill-in-the-blank (key term removed, distractors from other sentences)
//   2. Accurate-statement identification (real sentence vs. altered versions)
//   3. Definition completion (for sentences shaped like "X is/means/requires Y")
// Output is deterministic for the same input (seeded PRNG), which makes the
// demo reliable and repeatable for reviewers.

const STOPWORDS = new Set(
  `a an the and or but if then than that this these those there here of in on at to for from by with without as is are was were be been being it its it's he she they them his her their our your you we i not no nor so yet do does did done can could may might must shall should will would have has had having what which who whom whose when where why how all any both each few more most other some such only own same very just also into over under again further once about against between during before after above below up down out off because while such-as e.g i.e etc even ever never always often something anything nothing someone anyone one two three new old thing things`.split(
    /\s+/
  )
);

// --- small deterministic PRNG so results are stable per input ---
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --- text analysis ---
const ABBREV_GUARDS = [
  [/\bv\./gi, "v§"], // legal case names: Hamer v. Sidway
  [/\be\.g\./gi, "e§g§"],
  [/\bi\.e\./gi, "i§e§"],
  [/\betc\./gi, "etc§"],
  [/\bNo\./g, "No§"],
  [/\bU\.S\./g, "U§S§"],
];

function splitSentences(text) {
  let guarded = text.replace(/\s+/g, " ").trim();
  for (const [re, sub] of ABBREV_GUARDS) guarded = guarded.replace(re, sub);
  const raw = guarded.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [];
  return raw
    .map((s) => s.replace(/§/g, ".").trim())
    .filter((s) => s.split(" ").length >= 6 && /[a-zA-Z]/.test(s));
}

function words(sentence) {
  return sentence.replace(/[^\w\s'-]/g, " ").split(/\s+/).filter(Boolean);
}

function isContentWord(w) {
  const lower = w.toLowerCase().replace(/[^a-z'-]/g, "");
  // Skip possessives ("uncle's") and -ly adverbs ("traditionally") — nouns and
  // noun-like terms make far better blanks and distractors.
  if (lower.includes("'") || /ly$/.test(lower)) return false;
  return lower.length >= 4 && !STOPWORDS.has(lower);
}

// Rank a sentence's terms: prefer longer, rarer words.
function keyTerms(sentence, freq) {
  const seen = new Set();
  return words(sentence)
    .filter(isContentWord)
    .filter((w) => {
      const k = w.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort(
      (a, b) =>
        (freq.get(a.toLowerCase()) || 0) - (freq.get(b.toLowerCase()) || 0) ||
        b.length - a.length
    );
}

function buildFrequencyMap(sentences) {
  const freq = new Map();
  for (const s of sentences) {
    for (const w of words(s)) {
      const k = w.toLowerCase();
      freq.set(k, (freq.get(k) || 0) + 1);
    }
  }
  return freq;
}

function blankOut(sentence, term) {
  const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
  return sentence.replace(re, "_______");
}

function truncate(s, n) {
  return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…";
}

// --- question builders ---
function makeCloze(sentence, term, distractorTerms, rng) {
  const options = shuffled([term, ...distractorTerms.slice(0, 3)], rng);
  return {
    type: "Fill in the blank",
    question: `Fill in the blank: “${blankOut(sentence, term)}”`,
    options,
    correctIndex: options.findIndex((o) => o === term),
    explanation: `The source material states: “${sentence}” The missing term is “${term}.”`,
  };
}

function flipNegation(sentence) {
  // If the sentence already contains "not", removing it flips the meaning;
  // otherwise negate the first linking/modal verb. Avoids "does not not".
  if (/\bnot\b/i.test(sentence)) return sentence.replace(/\s+\bnot\b/i, "");
  return sentence.replace(
    /\b(is|are|was|were|can|may|must|will|does|do|requires|creates)\b/i,
    (m) => m + " not"
  );
}

function corruptSentence(sentence, ownTerm, replacementTerm) {
  if (ownTerm && replacementTerm) {
    const re = new RegExp(`\\b${ownTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(sentence)) {
      const swapped = sentence.replace(re, replacementTerm);
      if (swapped !== sentence) return swapped;
    }
  }
  return flipNegation(sentence);
}

function makeAccurateStatement(correctSentence, otherSentences, termsBySentence, rng) {
  const distractors = otherSentences.slice(0, 3).map((s, i) => {
    const own = termsBySentence.get(s)?.[0];
    const donor = termsBySentence.get(otherSentences[(i + 1) % otherSentences.length])?.[0];
    let corrupted = corruptSentence(s, own, donor);
    // A corruption that no-ops would leave a true statement among the
    // distractors — force a meaning flip in that case.
    if (corrupted === s) corrupted = flipNegation(s);
    return truncate(corrupted, 200);
  });
  const correct = truncate(correctSentence, 200);
  const options = shuffled([correct, ...distractors], rng);
  return {
    type: "Identify the accurate statement",
    question: "According to the material, which of the following statements is accurate?",
    options,
    correctIndex: options.findIndex((o) => o === correct),
    explanation: `This statement appears directly in the source material. The other options alter or negate a key detail from the original text.`,
  };
}

const DEFINITION_RE =
  /^(.{3,60}?)\s+(is|are|means|refers to|requires|occurs when)\s+(.{20,})$/i;

function makeDefinition(match, otherCompletions, rng) {
  const [, subject, verb, completion] = match;
  const correct = truncate(completion.replace(/[.!?]+$/, ""), 110);
  const distractors = otherCompletions
    .filter((c) => c !== correct)
    .slice(0, 3)
    .map((c) => truncate(c.replace(/[.!?]+$/, ""), 110));
  if (distractors.length < 3) return null;
  const options = shuffled([correct, ...distractors], rng);
  return {
    type: "Complete the definition",
    question: `According to the material, ${subject.trim()} ${verb.toLowerCase()}…`,
    options,
    correctIndex: options.findIndex((o) => o === correct),
    explanation: `The source material defines it directly: “${subject.trim()} ${verb.toLowerCase()} ${completion.trim()}”`,
  };
}

// --- main entry point ---
// options.misconception: free text describing what the learner keeps getting
// wrong. Its key terms are prioritized as blank targets and distractors so the
// question set biases toward the confused concepts.
export function generateQuestions(text, count = 5, options = {}) {
  const misconceptionTerms = new Set(
    words(options.misconception || "")
      .filter(isContentWord)
      .map((w) => w.toLowerCase())
  );
  const hits = (s) =>
    words(s).filter((w) => misconceptionTerms.has(w.toLowerCase())).length;

  const sentences = splitSentences(text);
  if (sentences.length < 4) {
    return {
      error:
        "Please paste a longer passage — at least four full sentences are needed to build meaningful questions and answer choices.",
    };
  }

  const rng = mulberry32(hashString(text));
  const freq = buildFrequencyMap(sentences);
  // Within each sentence, misconception-related terms rank first.
  const termsBySentence = new Map(
    sentences.map((s) => [
      s,
      keyTerms(s, freq).sort(
        (a, b) =>
          (misconceptionTerms.has(b.toLowerCase()) ? 1 : 0) -
          (misconceptionTerms.has(a.toLowerCase()) ? 1 : 0)
      ),
    ])
  );

  // Rank sentences: sentences touching the diagnosed misconception first,
  // then those with several distinct informative terms.
  const ranked = sentences
    .slice()
    .sort(
      (a, b) =>
        hits(b) * 3 + (termsBySentence.get(b)?.length || 0) -
        (hits(a) * 3 + (termsBySentence.get(a)?.length || 0))
    );

  // Pool of distractor terms drawn from the whole passage.
  const allTerms = [];
  for (const s of ranked) {
    for (const t of termsBySentence.get(s) || []) {
      if (!allTerms.some((x) => x.toLowerCase() === t.toLowerCase())) allTerms.push(t);
    }
  }

  // Definition-shaped sentences and their completions.
  const defMatches = sentences
    .map((s) => s.replace(/[.!?]+\s*$/, "").match(DEFINITION_RE))
    .filter(Boolean);
  const defCompletions = defMatches.map((m) => truncate(m[3].replace(/[.!?]+$/, ""), 110));

  const questions = [];
  const usedSentences = new Set();
  let defIdx = 0;

  for (let i = 0; questions.length < count && i < ranked.length * 2; i++) {
    const kind = questions.length % 3; // rotate: cloze, statement, definition

    if (kind === 2 && defIdx < defMatches.length) {
      const q = makeDefinition(defMatches[defIdx], defCompletions, rng);
      defIdx++;
      if (q) {
        questions.push(q);
        continue;
      }
    }

    const sentence = ranked.find((s) => !usedSentences.has(s));
    if (!sentence) break;
    usedSentences.add(sentence);

    // For blanks, avoid terms whose stem still appears elsewhere in the
    // sentence (e.g. blanking "modifications" while "Modification" is visible).
    const terms = (termsBySentence.get(sentence) || []).filter((t) => {
      const stem = t.toLowerCase().slice(0, 5);
      const remaining = blankOut(sentence, t).toLowerCase();
      return !remaining.includes(stem);
    });
    if (kind === 1) {
      const others = shuffled(
        sentences.filter((s) => s !== sentence),
        rng
      );
      questions.push(makeAccurateStatement(sentence, others, termsBySentence, rng));
    } else {
      const term = terms[0];
      const distractors = allTerms.filter(
        (t) => t.toLowerCase() !== term?.toLowerCase() && !sentence.toLowerCase().includes(t.toLowerCase())
      );
      if (term && distractors.length >= 3) {
        questions.push(makeCloze(sentence, term, shuffled(distractors, rng), rng));
      } else {
        const others = shuffled(
          sentences.filter((s) => s !== sentence),
          rng
        );
        questions.push(makeAccurateStatement(sentence, others, termsBySentence, rng));
      }
    }
  }

  // Flag questions that touch the diagnosed misconception.
  if (misconceptionTerms.size > 0) {
    for (const q of questions) {
      q.targeted = hits(q.question + " " + (q.explanation || "")) > 0;
    }
  }

  if (questions.length === 0) {
    return {
      error:
        "Couldn't build questions from this text. Try a passage with more distinct terminology.",
    };
  }
  return { questions };
}
