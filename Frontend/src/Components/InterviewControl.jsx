import React, { useEffect, useMemo, useState, useContext } from 'react';
import { userDataContext } from '../Context/userContext';

const ROLE_QUESTION_SETS = {
  client: [
    'Tell me about yourself and your background.',
    'Why should we hire you for this role?',
    'Describe a challenging project you handled.',
    'How do you handle deadlines and pressure?',
    'Where do you see yourself in five years?'
  ],
  user: [
    'What is your name and current role?',
    'What kind of job are you preparing for?',
    'Which strengths do you want to highlight?',
    'What is one example of your best work?',
    'What questions would you like to ask at the end?'
  ]
};

function speakText(text) {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1.05;
    utterance.onend = resolve;
    utterance.onerror = resolve;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  });
}

function listenOnce(timeoutMs = 8000) {
  return new Promise((resolve) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      resolve(null);
      return;
    }

    let settled = false;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      settled = true;
      const transcript = event.results[0][0].transcript.trim();
      try {
        recognition.stop();
      } catch (error) {}
      resolve(transcript);
    };

    recognition.onerror = () => {
      settled = true;
      try {
        recognition.stop();
      } catch (error) {}
      resolve(null);
    };

    recognition.onend = () => {
      if (!settled) resolve(null);
    };

    try {
      recognition.start();
    } catch (error) {
      resolve(null);
      return;
    }

    setTimeout(() => {
      if (!settled) {
        try {
          recognition.stop();
        } catch (error) {}
        resolve(null);
      }
    }, timeoutMs);
  });
}
  const ROLE_KEYWORDS = {
    client: [
      'lead', 'leadership', 'manage', 'managed', 'team', 'stakeholder', 'deliver', 'delivered',
      'project', 'results', 'impact', 'strategy', 'collaborate', 'collaborated', 'resolve', 'resolved',
      'deadline', 'ownership', 'communication'
    ],
    user: [
      'learn', 'learning', 'grow', 'goal', 'goals', 'strength', 'strengths', 'project', 'projects',
      'example', 'example', 'improve', 'improved', 'team', 'collaborate', 'collaborated', 'build', 'built'
    ]
  };

  function scoreAnswer(answer, question, role) {
    const text = (answer || '').trim();
    if (!text) {
      return {
        score: 0,
        lengthScore: 0,
        keywordScore: 0,
        clarityScore: 0,
        structureScore: 0,
        fillerPenalty: 0,
      };
    }

    const words = text.split(/\s+/).filter(Boolean);
    const sentences = text.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean);
    const lower = text.toLowerCase();
    const questionWords = (question || '').toLowerCase().split(/\s+/).filter(Boolean);
    const roleKeywords = ROLE_KEYWORDS[role] || [];
    const hasNumber = /\d/.test(text);

    let lengthScore = 15;
    if (words.length >= 5) lengthScore += 12;
    if (words.length >= 12) lengthScore += 15;
    if (words.length >= 22) lengthScore += 15;
    if (words.length >= 35) lengthScore += 10;
    if (words.length >= 50) lengthScore += 8;

    const strongWords = [
      'led', 'built', 'improved', 'managed', 'designed', 'created', 'delivered',
      'collaborated', 'resolved', 'achieved', 'project', 'team', 'result', 'impact',
      'example', 'challenge', 'responsible', 'worked', 'because', 'therefore', 'first', 'then'
    ];
    const roleHits = roleKeywords.reduce((count, word) => count + (lower.includes(word) ? 1 : 0), 0);
    const strongHits = strongWords.reduce((count, word) => count + (lower.includes(word) ? 1 : 0), 0);
    const keywordScore = Math.min(30, roleHits * 5 + strongHits * 2);

    const metricsBonus = hasNumber ? 8 : 0;

    const claritySignals = ['because', 'for example', 'for instance', 'so that', 'therefore', 'however'];
    const clarityHits = claritySignals.reduce((count, phrase) => count + (lower.includes(phrase) ? 1 : 0), 0);
    const questionRelevance = questionWords.filter((word) => word.length > 4 && lower.includes(word)).length;
    const clarityScore = Math.min(20, (sentences.length >= 2 ? 8 : 0) + clarityHits * 3 + Math.min(6, questionRelevance * 2));

    const structureSignals = [
      /\b(first|second|third|finally)\b/i,
      /\b(example|for example|for instance)\b/i,
      /\b(started|then|after that|next|resulted)\b/i,
      /\b(i learned|i improved|i achieved|i delivered)\b/i,
    ];
    const structureHits = structureSignals.reduce((count, pattern) => count + (pattern.test(text) ? 1 : 0), 0);
    const structureScore = Math.min(18, structureHits * 6 + (text.includes(',') ? 2 : 0) + (text.includes(';') ? 2 : 0));

    const fillerHits = ['um', 'uh', 'like', 'basically'].reduce(
      (count, word) => count + (new RegExp(`\\b${word}\\b`, 'i').test(text) ? 1 : 0),
      0
    );
    const fillerPenalty = fillerHits * 4;

    const score = Math.max(
      0,
      Math.min(100, Math.round(lengthScore + keywordScore + metricsBonus + clarityScore + structureScore - fillerPenalty))
    );

    return {
      score,
      lengthScore,
      keywordScore,
      clarityScore,
      structureScore,
      fillerPenalty,
    };
  }

export default function InterviewControl() {
  const { serverURL, assistantListeningEnabled, setAssistantListeningEnabled } = useContext(userDataContext);

  const [role, setRole] = useState('client');
  const [questions, setQuestions] = useState(() => ROLE_QUESTION_SETS.client);
  const [mode, setMode] = useState('idle'); // idle | asking | review
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [editingQuestions, setEditingQuestions] = useState(false);
  const [draftQuestions, setDraftQuestions] = useState('');
  const [status, setStatus] = useState('');

  const answerBreakdowns = useMemo(
    () => answers.map((answer, index) => scoreAnswer(answer, questions[index], role)),
    [answers, questions, role]
  );
  const answerScores = useMemo(() => answerBreakdowns.map((item) => item.score), [answerBreakdowns]);
  const overallScore = useMemo(() => {
    if (!answerScores.length) return 0;
    return Math.round(answerScores.reduce((sum, value) => sum + value, 0) / answerScores.length);
  }, [answerScores]);

  const summaryNotes = useMemo(() => {
    if (!answerScores.length) return [];
    const notes = [];
    if (overallScore >= 80) notes.push('Strong overall interview performance.');
    else if (overallScore >= 60) notes.push('Solid answers with room to add more detail.');
    else notes.push('Answers need more structure and concrete examples.');

    const bestIndex = answerScores.indexOf(Math.max(...answerScores));
    if (bestIndex >= 0 && questions[bestIndex]) {
      notes.push(`Best response: ${questions[bestIndex]}`);
    }

    const weakIndex = answerScores.indexOf(Math.min(...answerScores));
    if (weakIndex >= 0 && questions[weakIndex]) {
      notes.push(`Improve this answer: ${questions[weakIndex]}`);
    }

    const avgKeyword = Math.round(
      answerBreakdowns.reduce((sum, item) => sum + item.keywordScore, 0) / Math.max(1, answerBreakdowns.length)
    );
    if (avgKeyword < 12) notes.push('Use more role-specific keywords and measurable outcomes.');

    const avgStructure = Math.round(
      answerBreakdowns.reduce((sum, item) => sum + item.structureScore, 0) / Math.max(1, answerBreakdowns.length)
    );
    if (avgStructure < 6) notes.push('Try structuring answers with first/then/result or example-based framing.');

    return notes;
  }, [answerBreakdowns, answerScores, overallScore, questions]);

  useEffect(() => {
    try {
      const savedRole = localStorage.getItem('jarvis_interview_role');
      if (savedRole === 'client' || savedRole === 'user') {
        setRole(savedRole);
      }
    } catch (error) {}
  }, []);

  useEffect(() => {
    try {
      const savedQuestions = localStorage.getItem(`jarvis_questions_${role}`);
      if (savedQuestions) {
        const parsed = JSON.parse(savedQuestions);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed);
          return;
        }
      }
    } catch (error) {}

    setQuestions(ROLE_QUESTION_SETS[role]);
  }, [role]);

  useEffect(() => {
    localStorage.setItem('jarvis_interview_role', role);
  }, [role]);

  useEffect(() => {
    if (editingQuestions) {
      setDraftQuestions(questions.join('\n'));
    }
  }, [editingQuestions, questions]);

  const startInterview = async () => {
    setAssistantListeningEnabled(false);
    setAnswers([]);
    setCurrentIndex(0);
    setMode('asking');
    setStatus(`Starting ${role} mock interview...`);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('Voice interview is not supported in this browser.');
      setMode('idle');
      setAssistantListeningEnabled(true);
      return;
    }

    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index];
      setCurrentIndex(index);
      setStatus(`Asking: ${question}`);
      await speakText(question);

      let answer = '';
      let attempts = 0;
      while (!answer && attempts < 3) {
        setStatus(attempts === 0 ? 'Listening for answer...' : 'Please repeat your answer...');
        answer = await listenOnce(9000) || '';
        attempts += 1;
        if (!answer && attempts < 3) {
          await speakText('I did not catch that. Please repeat your answer.');
        }
      }

      setAnswers((prev) => {
        const next = [...prev];
        next[index] = answer;
        return next;
      });
    }

    setMode('review');
    setStatus('Review your answers, then save or edit.');
  };

  const saveInterview = async () => {
    setStatus('Saving interview...');
    try {
      const base = serverURL || '';
      const res = await fetch(base + '/api/jarvis/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions,
          answers,
          metadata: { source: 'frontend', role },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'save failed');
      setStatus(`Interview saved, id: ${json.id}`);
      setMode('idle');
      setAssistantListeningEnabled(true);
    } catch (error) {
      setStatus(`Save failed: ${error.message}`);
    }
  };

  const cancelInterview = () => {
    setMode('idle');
    setStatus('Interview cancelled');
    setAssistantListeningEnabled(true);
  };

  const openQuestionEditor = () => {
    setDraftQuestions(questions.join('\n'));
    setEditingQuestions(true);
  };

  const applyQuestionEdits = () => {
    const cleaned = draftQuestions.split('\n').map((line) => line.trim()).filter(Boolean);
    if (cleaned.length > 0) {
      localStorage.setItem(`jarvis_questions_${role}`, JSON.stringify(cleaned));
      setQuestions(cleaned);
    }
    setEditingQuestions(false);
  };

  const saveAnswerEdit = (index, value) => {
    const next = [...answers];
    next[index] = value;
    setAnswers(next);
  };

  const displayQuestions = editingQuestions
    ? draftQuestions.split('\n').map((line) => line.trim()).filter(Boolean)
    : questions;

  const summaryLabel = overallScore >= 80 ? 'Excellent' : overallScore >= 60 ? 'Good' : 'Needs work';

  return (
    <div className="fixed bottom-6 left-6 bg-zinc-900/95 backdrop-blur p-4 rounded-2xl shadow-2xl w-[min(92vw,28rem)] z-50 border border-zinc-700">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm text-white font-semibold">Mock Interview</div>
            <div className="text-[11px] text-zinc-400">Mic answers, spoken questions, review before save</div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={openQuestionEditor}
              className="px-2 py-1 bg-zinc-800 text-white rounded-lg text-xs"
              type="button"
            >
              Edit
            </button>
            <button
              onClick={startInterview}
              disabled={mode === 'asking'}
              className="px-3 py-1.5 bg-white text-black rounded-lg text-sm font-semibold disabled:opacity-50"
              type="button"
            >
              {mode === 'asking' ? 'Running...' : 'Start'}
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRole('client')}
            className={`flex-1 rounded-lg px-3 py-2 text-sm border ${role === 'client' ? 'bg-blue-500 text-white border-blue-400' : 'bg-zinc-800 text-zinc-200 border-zinc-700'}`}
          >
            Client mock
          </button>
          <button
            type="button"
            onClick={() => setRole('user')}
            className={`flex-1 rounded-lg px-3 py-2 text-sm border ${role === 'user' ? 'bg-blue-500 text-white border-blue-400' : 'bg-zinc-800 text-zinc-200 border-zinc-700'}`}
          >
            User practice
          </button>
        </div>

        <div className="text-xs text-zinc-400 min-h-5">{status}</div>
        <div className="text-[11px] text-zinc-500">
          Assistant mic: {assistantListeningEnabled ? 'on' : 'paused'}
        </div>

        {editingQuestions && (
          <div className="mt-1 space-y-2">
            <textarea
              value={draftQuestions}
              onChange={(e) => setDraftQuestions(e.target.value)}
              className="w-full h-32 p-3 rounded-lg bg-black text-white border border-zinc-700 outline-none text-sm"
              placeholder="One question per line"
            />
            <div className="flex gap-2">
              <button onClick={applyQuestionEdits} className="px-3 py-1.5 bg-white text-black rounded-lg text-sm" type="button">
                Apply questions
              </button>
              <button onClick={() => setEditingQuestions(false)} className="px-3 py-1.5 bg-zinc-700 text-white rounded-lg text-sm" type="button">
                Cancel
              </button>
            </div>
          </div>
        )}

        {mode === 'review' && (
          <div className="mt-1 space-y-3">
            <div className="rounded-xl bg-linear-to-br from-zinc-800 to-zinc-900 border border-zinc-700 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm text-white font-medium">Final Mock Interview Summary</div>
                  <div className="text-[11px] text-zinc-400">{summaryLabel} performance summary for the {role} interview</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{overallScore}%</div>
                  <div className="text-[11px] text-zinc-400">Overall score</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2">
                {summaryNotes.map((note) => (
                  <div key={note} className="text-xs text-zinc-200 bg-black/30 rounded-lg px-3 py-2 border border-zinc-700">
                    {note}
                  </div>
                ))}
              </div>
            </div>

            <div className="text-sm text-white font-medium">Review answers</div>
            <div className="flex flex-col gap-3 max-h-64 overflow-auto pr-1">
              {displayQuestions.map((question, index) => (
                <div key={`${question}-${index}`} className="rounded-xl bg-zinc-800 p-3 border border-zinc-700">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="text-xs text-zinc-300 leading-relaxed flex-1">{question}</div>
                    <div className="shrink-0 text-[11px] rounded-full px-2 py-1 bg-zinc-950 text-white border border-zinc-700">
                      {answerScores[index] ?? 0}%
                    </div>
                  </div>
                  <textarea
                    value={answers[index] || ''}
                    onChange={(e) => saveAnswerEdit(index, e.target.value)}
                    className="w-full h-24 p-2 rounded-lg bg-black text-white border border-zinc-700 outline-none text-sm"
                    placeholder="Answer"
                  />
                  <div className="mt-2 h-2 rounded-full bg-zinc-700 overflow-hidden">
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${Math.max(0, Math.min(100, answerScores[index] || 0))}%` }}
                    />
                  </div>
                  <div className="mt-2 text-[11px] text-zinc-400 flex flex-wrap gap-x-3 gap-y-1">
                    <span>Length {answerBreakdowns[index]?.lengthScore ?? 0}</span>
                    <span>Keywords {answerBreakdowns[index]?.keywordScore ?? 0}</span>
                    <span>Clarity {answerBreakdowns[index]?.clarityScore ?? 0}</span>
                    <span>Structure {answerBreakdowns[index]?.structureScore ?? 0}</span>
                    <span>Penalty -{answerBreakdowns[index]?.fillerPenalty ?? 0}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={saveInterview} className="flex-1 px-3 py-2 bg-white text-black rounded-lg font-semibold" type="button">
                Save interview
              </button>
              <button onClick={cancelInterview} className="px-3 py-2 bg-zinc-700 text-white rounded-lg" type="button">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
