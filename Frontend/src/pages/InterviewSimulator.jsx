import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiDownload, FiMic, FiPause, FiPlay, FiSend } from "react-icons/fi";
import { userDataContext } from "../Context/userContext";

const emptyCandidate = {
  fullName: "",
  email: "",
  experience: "",
  experienceType: "Fresher",
  college: "",
  currentCompany: "",
  desiredRole: "Software Engineer",
  difficulty: "Medium",
  duration: "30 Minutes",
};

const readQuestionText = (question) => question?.question || question?.problemStatement || question?.title || "Interview complete.";

export default function InterviewSimulator() {
  const { serverURL, userData } = useContext(userDataContext);
  const [config, setConfig] = useState({ roles: [], difficulties: ["Easy", "Medium", "Hard"], durations: ["15 Minutes", "30 Minutes", "45 Minutes", "60 Minutes"] });
  const [candidate, setCandidate] = useState({ ...emptyCandidate, fullName: userData?.name || "", email: userData?.email || "" });
  const [sessionId, setSessionId] = useState("");
  const [companyStyle, setCompanyStyle] = useState("");
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState("");
  const [turns, setTurns] = useState([]);
  const [evaluation, setEvaluation] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  React.useEffect(() => {
    fetch(`${serverURL}/api/interview/config`)
      .then((res) => res.json())
      .then((data) => setConfig(data))
      .catch(() => {});
  }, [serverURL]);

  const speak = (text) => {
    if (!voiceEnabled || !text || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  };

  const startInterview = async (event) => {
    event.preventDefault();
    setLoading(true);
    setReport(null);
    setEvaluation(null);
    setTurns([]);
    try {
      const res = await fetch(`${serverURL}/api/interview/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidate }),
      });
      const data = await res.json();
      setSessionId(data.sessionId);
      setCompanyStyle(data.companyStyle);
      setQuestion(data.question);
      speak(readQuestionText(data.question));
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim() || !question) return;
    setLoading(true);
    try {
      const res = await fetch(`${serverURL}/api/interview/sessions/${sessionId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      const data = await res.json();
      setTurns((items) => [...items, { question, answer, evaluation: data.evaluation }]);
      setEvaluation(data.evaluation);
      setAnswer("");
      setQuestion(data.nextQuestion);
      if (data.nextQuestion) speak(readQuestionText(data.nextQuestion));
      if (data.completed) await loadReport();
    } finally {
      setLoading(false);
    }
  };

  const loadReport = async () => {
    if (!sessionId) return;
    const res = await fetch(`${serverURL}/api/interview/sessions/${sessionId}/report`);
    const data = await res.json();
    setReport(data.report);
  };

  const printReport = () => window.print();

  return (
    <div className="interview-shell">
      <header className="interview-topbar">
        <Link to="/" className="interview-link"><FiArrowLeft /> Platform</Link>
        <div><strong>AI Interview Simulator</strong><span>{companyStyle || "Adaptive human-centered coaching"}</span></div>
        <button className="interview-icon-btn" onClick={() => setVoiceEnabled((value) => !value)} aria-label="Toggle voice">{voiceEnabled ? <FiPause /> : <FiPlay />}</button>
      </header>

      {!sessionId ? (
        <form className="interview-setup" onSubmit={startInterview}>
          <section className="interview-panel setup-panel">
            <h1>Practice your next interview with AI coaching</h1>
            <p className="text-slate-300">Choose your target role, experience level, and challenge style before you begin.</p>
            <div className="interview-form-grid">
              <input required placeholder="Full name" value={candidate.fullName} onChange={(e) => setCandidate({ ...candidate, fullName: e.target.value })} />
              <input required type="email" placeholder="Email" value={candidate.email} onChange={(e) => setCandidate({ ...candidate, email: e.target.value })} />
              <input placeholder="Experience, e.g. 2 years" value={candidate.experience} onChange={(e) => setCandidate({ ...candidate, experience: e.target.value })} />
              <select value={candidate.experienceType} onChange={(e) => setCandidate({ ...candidate, experienceType: e.target.value })}><option>Fresher</option><option>Experienced</option></select>
              <input placeholder="College optional" value={candidate.college} onChange={(e) => setCandidate({ ...candidate, college: e.target.value })} />
              <input placeholder="Current company optional" value={candidate.currentCompany} onChange={(e) => setCandidate({ ...candidate, currentCompany: e.target.value })} />
              <select value={candidate.desiredRole} onChange={(e) => setCandidate({ ...candidate, desiredRole: e.target.value })}>{config.roles.map((role) => <option key={role}>{role}</option>)}</select>
              <select value={candidate.difficulty} onChange={(e) => setCandidate({ ...candidate, difficulty: e.target.value })}>{config.difficulties.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={candidate.duration} onChange={(e) => setCandidate({ ...candidate, duration: e.target.value })}>{config.durations.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <button className="interview-primary" disabled={loading}>{loading ? "Generating interview..." : "Start mock interview"}</button>
          </section>
        </form>
      ) : (
        <main className="interview-grid">
          <section className="interview-panel question-panel">
            <div className="round-row"><span>{question?.round || "report"}</span><span>{question?.difficulty || candidate.difficulty}</span></div>
            {question ? (
              <>
                <h1>{question.title || question.topic || question.type}</h1>
                <p>{readQuestionText(question)}</p>
                {question.constraints && <div className="code-meta">{question.constraints.map((item) => <span key={item}>{item}</span>)}</div>}
                {question.examples && <pre>{JSON.stringify(question.examples, null, 2)}</pre>}
                {question.starterCode && <pre>{question.starterCode}</pre>}
                <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Answer as if you are speaking to a senior interviewer..." />
                <div className="answer-actions"><button onClick={() => setAnswer((value) => value)} className="interview-icon-btn"><FiMic /> Speak</button><button onClick={submitAnswer} disabled={loading || !answer.trim()} className="interview-primary"><FiSend /> Submit answer</button></div>
              </>
            ) : <button className="interview-primary" onClick={loadReport}>Generate final report</button>}
          </section>

          <aside className="interview-panel feedback-panel">
            <h2>Live evaluation</h2>
            {evaluation ? <><div className="score-ring">{evaluation.score}</div><p>{evaluation.feedback}</p><div className="mini-list">{evaluation.strengths.map((item) => <span key={item}>{item}</span>)}{evaluation.weaknesses.map((item) => <span key={item}>{item}</span>)}</div></> : <p>Scores and follow-ups appear after each answer.</p>}
            <h2>Transcript</h2>
            <div className="turn-list">{turns.map((turn, index) => <article key={`${turn.question.id}-${index}`}><strong>{readQuestionText(turn.question)}</strong><p>{turn.answer}</p><span>{turn.evaluation.score}/100</span></article>)}</div>
          </aside>

          {report && <section className="interview-panel report-panel">
            <div className="report-head"><h2>Final report</h2><button className="interview-icon-btn" onClick={printReport}><FiDownload /> PDF</button></div>
            <div className="report-scores"><span>Overall {report.overallScore}</span><span>Technical {report.technicalScore}</span><span>Coding {report.codingScore}</span><span>HR {report.hrScore}</span><span>Communication {report.communicationScore}</span></div>
            <p>{report.summary}</p>
            <div className="report-columns">{["strengths", "weaknesses", "knowledgeGaps", "recommendedTopics", "suggestedLearningResources", "idealAnswers"].map((key) => <div key={key}><h3>{key.replace(/([A-Z])/g, " $1")}</h3>{report[key]?.map((item) => <p key={item}>{item}</p>)}</div>)}</div>
            <strong>{report.hiringRecommendation}</strong><p>{report.companyReadiness}</p>
          </section>}
        </main>
      )}
    </div>
  );
}
