import { useEffect, useMemo, useState } from "react";
import { generateQuestions } from "./generator";

const SAMPLE_CONTENT = `Consideration is the bargained-for exchange of value that makes a promise legally enforceable. Under the bargain theory, a promise is supported by consideration when the promisor seeks something in exchange and the promisee gives that thing in response to the promise. Courts generally do not inquire into the adequacy of consideration, so even a peppercorn can suffice if it was truly bargained for. A gratuitous promise, such as a promise to give a gift, is unenforceable because nothing is sought or given in return. Past consideration is not valid consideration because an act already performed cannot be bargained for in exchange for a new promise. The preexisting duty rule provides that performing an obligation one already owes is not consideration for a new promise. In Hamer v. Sidway, an uncle's promise to pay his nephew for refraining from drinking and smoking was enforceable because the nephew's forbearance was a legal detriment. Forbearance means giving up a legal right, and it counts as consideration even if the promisee suffers no economic loss. A promise that leaves performance entirely optional to the promisor is illusory and cannot serve as consideration. Promissory estoppel allows enforcement of some promises without consideration when the promisee reasonably and foreseeably relies on the promise to their detriment. Modification of an existing contract traditionally requires new consideration, although the UCC permits good-faith modifications of contracts for the sale of goods without it. Nominal consideration recited merely for form, without any actual bargain, generally does not satisfy the consideration requirement.`;

const SAMPLE_OBJECTIVE =
  "Apply the consideration doctrine to novel fact patterns, distinguishing enforceable bargains from unenforceable promises and why.";

const SAMPLE_MISCONCEPTION =
  "Student treats any promise as enforceable: assumes past consideration and preexisting duties count as valid consideration, and overlooks that a gratuitous promise is unenforceable without a bargained-for exchange.";

const LETTERS = ["A", "B", "C", "D"];
const NAV_ITEMS = ["Assignments", "MCQ Bank", "Practice Generator", "My Progress", "Messages"];

function countSentences(text) {
  return (text.match(/[^.!?]+[.!?]+/g) || []).filter((s) => s.trim().split(/\s+/).length >= 6).length;
}

export default function App() {
  const [text, setText] = useState("");
  const [objective, setObjective] = useState("");
  const [misconception, setMisconception] = useState("");
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(
    () => ({
      drafted: questions?.length || 0,
      sentences: questions ? countSentences(text) : 0,
      types: questions ? new Set(questions.map((q) => q.type)).size : 0,
      ready: questions?.length || 0,
    }),
    [questions, text]
  );

  const handleGenerate = () => {
    setError(null);
    setQuestions(null);
    setCopied(false);
    const result = generateQuestions(text, 5, { misconception, objective });
    if (result.error) {
      setError(result.error);
    } else {
      setQuestions(result.questions);
    }
  };

  const handleSample = () => {
    setText(SAMPLE_CONTENT);
    setObjective(SAMPLE_OBJECTIVE);
    setMisconception(SAMPLE_MISCONCEPTION);
    setError(null);
    setQuestions(null);
    setCopied(false);
  };

  const handleExport = async () => {
    if (!questions) return;
    let out = "PRACTICE QUESTION SET\n";
    if (objective.trim()) out += `Learning objective: ${objective.trim()}\n`;
    if (misconception.trim()) out += `Targeted misconception: ${misconception.trim()}\n`;
    out += "\n";
    questions.forEach((q, i) => {
      out += `${i + 1}. ${q.question}\n`;
      q.options.forEach((opt, j) => {
        out += `   ${LETTERS[j]}. ${opt}\n`;
      });
      out += `   Answer: ${LETTERS[q.correctIndex]} — ${q.explanation}\n\n`;
    });
    try {
      await navigator.clipboard.writeText(out);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked (permissions/focus) — download as a file instead.
      const url = URL.createObjectURL(new Blob([out], { type: "text/plain" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "practice-set.txt";
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // ?demo=1 pre-loads the sample content and generates immediately — a
  // one-click demonstration link for reviewers.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo")) {
      setText(SAMPLE_CONTENT);
      setObjective(SAMPLE_OBJECTIVE);
      setMisconception(SAMPLE_MISCONCEPTION);
      const result = generateQuestions(SAMPLE_CONTENT, 5, {
        misconception: SAMPLE_MISCONCEPTION,
        objective: SAMPLE_OBJECTIVE,
      });
      if (!result.error) setQuestions(result.questions);
    }
  }, []);

  return (
    <>
      <nav className="topnav">
        <div className="nav-inner">
          <span className="brand">
            BARBRI <span className="brand-light">Bar Review</span>
          </span>
          <ul className="nav-links">
            {NAV_ITEMS.map((item) => (
              <li key={item} className={item === "Practice Generator" ? "active" : ""}>
                {item}
              </li>
            ))}
          </ul>
          <span className="avatar" aria-hidden="true">TU</span>
        </div>
      </nav>

      <div className="app">
        <header>
          <h1>Practice Question Generator</h1>
          <p className="tagline">
            Paste educational content and generate five multiple-choice practice
            questions instantly — built entirely in your browser. No accounts, no
            API keys, nothing to install.
          </p>
        </header>

        <div className="statsrow">
          <div className="stat">
            <span className="stat-num blue">{stats.drafted}</span>
            <span className="stat-label">Questions Drafted</span>
          </div>
          <div className="stat">
            <span className="stat-num blue">{stats.sentences}</span>
            <span className="stat-label">Sentences Analyzed</span>
          </div>
          <div className="stat">
            <span className="stat-num blue">{stats.types}</span>
            <span className="stat-label">Question Types</span>
          </div>
          <div className="stat">
            <span className="stat-num green">
              {stats.ready} <span className="stat-sub">ready</span>
            </span>
            <span className="stat-label">Ready to Review</span>
          </div>
          <button className="export" onClick={handleExport} disabled={!questions}>
            {copied ? "Copied to clipboard ✓" : "Export Question Set"}
          </button>
        </div>

        <h2 className="section-head">1 · Session Inputs</h2>
        <section className="panel">
          <label htmlFor="content">
            Source material <span className="hint">— the rule or teaching text open in this session (lecture notes, an outline section, a textbook excerpt; paste anything)</span>
          </label>
          <textarea
            id="content"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a passage of study material here…"
          />

          <label htmlFor="objective">
            Learning objective <span className="hint">— one sentence</span>
          </label>
          <input
            id="objective"
            type="text"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="What should the learner be able to do after this practice set?"
          />

          <label htmlFor="misconception">
            Diagnosed misconception to target{" "}
            <span className="hint">— what this learner keeps getting wrong (questions will prioritize these concepts)</span>
          </label>
          <textarea
            id="misconception"
            className="short"
            value={misconception}
            onChange={(e) => setMisconception(e.target.value)}
            placeholder="Describe the specific confusion this practice set should attack…"
          />

          <div className="actions">
            <button className="primary" onClick={handleGenerate} disabled={!text.trim()}>
              Generate Questions
            </button>
            <button className="ghost" onClick={handleSample}>
              Sample Content
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        {questions && (
          <section className="results" aria-label="Generated questions">
            <h2 className="section-head">2 · Practice Set — {questions.length} questions</h2>
            {objective.trim() && (
              <p className="objective-line">
                <strong>Learning objective:</strong> {objective.trim()}
              </p>
            )}
            {questions.map((q, i) => (
              <article className="card" key={i}>
                <div className="card-head">
                  <span className="qnum">Question {i + 1}</span>
                  <span className="tags">
                    {q.targeted && <span className="qtarget">Targets misconception</span>}
                    <span className="qtype">{q.type}</span>
                  </span>
                </div>
                <p className="question">{q.question}</p>
                <ol className="options">
                  {q.options.map((opt, j) => (
                    <li key={j} className={j === q.correctIndex ? "correct" : ""}>
                      <span className="letter">{LETTERS[j]}.</span>
                      <span>{opt}</span>
                      {j === q.correctIndex && <span className="badge">Correct answer</span>}
                    </li>
                  ))}
                </ol>
                <div className="explanation">
                  <strong>Explanation:</strong> {q.explanation}
                </div>
              </article>
            ))}
          </section>
        )}

        <footer>
          Runs entirely client-side — your content never leaves the browser.
          Built as an MVP to demonstrate the product workflow.
        </footer>
      </div>
    </>
  );
}
