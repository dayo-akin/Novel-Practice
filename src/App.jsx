import { useEffect, useState } from "react";
import { generateQuestions } from "./generator";

const SAMPLE_CONTENT = `Consideration is the bargained-for exchange of value that makes a promise legally enforceable. Under the bargain theory, a promise is supported by consideration when the promisor seeks something in exchange and the promisee gives that thing in response to the promise. Courts generally do not inquire into the adequacy of consideration, so even a peppercorn can suffice if it was truly bargained for. A gratuitous promise, such as a promise to give a gift, is unenforceable because nothing is sought or given in return. Past consideration is not valid consideration because an act already performed cannot be bargained for in exchange for a new promise. The preexisting duty rule provides that performing an obligation one already owes is not consideration for a new promise. In Hamer v. Sidway, an uncle's promise to pay his nephew for refraining from drinking and smoking was enforceable because the nephew's forbearance was a legal detriment. Forbearance means giving up a legal right, and it counts as consideration even if the promisee suffers no economic loss. A promise that leaves performance entirely optional to the promisor is illusory and cannot serve as consideration. Promissory estoppel allows enforcement of some promises without consideration when the promisee reasonably and foreseeably relies on the promise to their detriment. Modification of an existing contract traditionally requires new consideration, although the UCC permits good-faith modifications of contracts for the sale of goods without it. Nominal consideration recited merely for form, without any actual bargain, generally does not satisfy the consideration requirement.`;

const LETTERS = ["A", "B", "C", "D"];

export default function App() {
  const [text, setText] = useState("");
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState(null);

  const handleGenerate = () => {
    setError(null);
    setQuestions(null);
    const result = generateQuestions(text, 5);
    if (result.error) {
      setError(result.error);
    } else {
      setQuestions(result.questions);
    }
  };

  const handleSample = () => {
    setText(SAMPLE_CONTENT);
    setError(null);
    setQuestions(null);
  };

  // ?demo=1 pre-loads the sample content and generates immediately — a
  // one-click demonstration link for reviewers.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo")) {
      setText(SAMPLE_CONTENT);
      const result = generateQuestions(SAMPLE_CONTENT, 5);
      if (!result.error) setQuestions(result.questions);
    }
  }, []);

  return (
    <div className="app">
      <header>
        <h1>Practice Question Generator</h1>
        <p className="tagline">
          Paste educational content, click generate, and get five multiple-choice
          practice questions — built instantly in your browser. No accounts, no
          API keys, nothing to install.
        </p>
      </header>

      <section className="panel">
        <label htmlFor="content">Educational content</label>
        <textarea
          id="content"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a passage of study material here — lecture notes, an outline section, a textbook excerpt…"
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
          <h2>Practice set — {questions.length} questions</h2>
          {questions.map((q, i) => (
            <article className="card" key={i}>
              <div className="card-head">
                <span className="qnum">Question {i + 1}</span>
                <span className="qtype">{q.type}</span>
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
  );
}
