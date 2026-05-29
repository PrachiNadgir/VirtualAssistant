import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  FiBell,
  FiCamera,
  FiCpu,
  FiMic,
  FiMoon,
  FiPlus,
  FiSettings,
  FiSend,
  FiSun,
  FiMessageSquare,
  FiZap,
} from "react-icons/fi";
import fallbackAssistant from "../assets/img5.avif";
import { userDataContext } from "../Context/userContext";
import { createSpeechService } from "../services/speechService";
import { createMicService } from "../services/micService";
import { getVoiceModeOptions } from "../services/voiceManager";
import { createActionEngine } from "../services/actionEngine";

const interviewQuestions = [
  "Tell me about yourself and your background.",
  "Why should we hire you for this role?",
  "Describe a challenging project you handled.",
  "How do you handle deadlines and pressure?",
  "Where do you see yourself in five years?",
  "What would your manager say is your biggest strength?",
];

const quickActions = [
  { label: "Interview", icon: FiMic },
  { label: "Resume Review", icon: FiMessageSquare },
  { label: "Coding Practice", icon: FiCpu },
  { label: "AI Coach", icon: FiZap },
  { label: "Notes", icon: FiPlus },
  { label: "Settings", icon: FiSettings },
];

const nowString = (date) =>
  date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

const createMessage = (role, text) => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  role,
  text,
  time: nowString(new Date()),
});

const createActivity = (title, detail) => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  title,
  detail,
  time: nowString(new Date()),
});

function resolveAssistantImage(userData, serverURL, imageFallback) {
  const image = (userData?.assistantImage || "").trim();
  if (!image || image === "input" || imageFallback) return fallbackAssistant;
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  if (image.startsWith("/assets/")) return image;
  if (image.startsWith("/public/")) return `${serverURL}${image}`;
  if (image.startsWith("/")) return image;
  return `${serverURL}/${image.replace(/^\/+/, "")}`;
}

export default function HomePage() {
  const { userData, setUserData, serverURL, assistantListeningEnabled, setAssistantListeningEnabled } =
    useContext(userDataContext);
  const navigate = useNavigate();

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  const assistantName = userData?.assistantName || "Jarvis";
  const userName = userData?.name || "Pilot";

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("jarvis_theme") || "neon";
    } catch {
      return "neon";
    }
  });
  const [now, setNow] = useState(() => new Date());
  const [messages, setMessages] = useState(() => [
    createMessage("assistant", `Welcome back, ${userName}. Your AI operating system is online.`),
  ]);
  const [composer, setComposer] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("Tap the mic to start speaking.");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [typing, setTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [assistantUnlocked, setAssistantUnlocked] = useState(false);
  const [imageFallback, setImageFallback] = useState(false);
  const [voiceMode, setVoiceMode] = useState(() => {
    try {
      return localStorage.getItem("jarvis_voice_mode") || "auto";
    } catch {
      return "auto";
    }
  });
  const [activeVoiceSummary, setActiveVoiceSummary] = useState("System voice");
  const [micPermission, setMicPermission] = useState("unknown");
  const [voiceError, setVoiceError] = useState("");
  const [micError, setMicError] = useState("");
  const voiceModeOptions = useMemo(() => getVoiceModeOptions(), []);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [collapsedInterview, setCollapsedInterview] = useState(false);
  const [activeDock, setActiveDock] = useState("Interview");
  const [notifications, setNotifications] = useState(() => [
    { id: "boot", title: "System ready", detail: "Neural dashboard has initialized.", time: nowString(new Date()) },
  ]);
  const [actionFeed, setActionFeed] = useState(() => [
    { id: "feed-boot", text: "Smart Voice Actions ready", detail: "Awaiting voice commands.", status: "done", timestamp: nowString(new Date()) },
  ]);
  const [timeline, setTimeline] = useState(() => [
    { id: "start", title: "Boot sequence", detail: "Workspace online and awaiting input.", time: nowString(new Date()) },
  ]);
  const [interviewState, setInterviewState] = useState("idle");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [interviewScore, setInterviewScore] = useState(74);

  const messagesEndRef = useRef(null);
  const messagesRef = useRef(null);
  const composerRef = useRef(null);
  const fileInputRef = useRef(null);
  const sendMessageRef = useRef(null);
  const assistantUnlockedRef = useRef(false);
  const assistantListeningRef = useRef(assistantListeningEnabled);
  const isSpeakingRef = useRef(false);
  const interviewTimerRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const speechServiceRef = useRef(null);
  const micServiceRef = useRef(null);
  const actionEngineRef = useRef(null);

  if (!speechServiceRef.current) {
    speechServiceRef.current = createSpeechService({
      onStart: () => {
        setIsSpeaking(true);
        setVoiceError("");
      },
      onEnd: () => {
        setIsSpeaking(false);
      },
      onError: (message) => {
        setVoiceError(message);
        setIsSpeaking(false);
        console.error(message);
      },
      onVoiceChange: (summary) => {
        setActiveVoiceSummary(summary);
      },
    });
  }

  if (!micServiceRef.current) {
    micServiceRef.current = createMicService({
      autoRestart: false,
      onStart: () => {
        setIsListening(true);
        setMicError("");
      },
      onEnd: () => {
        setIsListening(false);
      },
      onTranscript: ({ transcript }) => {
        setInterimTranscript("");
        setLiveTranscript(transcript);
        setComposer(transcript);
        if (sendMessageRef.current) {
          sendMessageRef.current(transcript, { source: "voice" });
        }
      },
      onInterimTranscript: (transcript) => {
        setInterimTranscript(transcript);
        setLiveTranscript(transcript);
      },
      onError: (message) => {
        if (/no-speech|aborted/i.test(message)) {
          return;
        }
        setMicError(message);
        console.error(message);
      },
      onPermissionChange: (state) => {
        setMicPermission(state);
      },
    });
  }

  const speechService = speechServiceRef.current;
  const micService = micServiceRef.current;

  if (!actionEngineRef.current) {
    actionEngineRef.current = createActionEngine({
      serverURL,
      timezone,
      onFeedItem: (item) => {
        setActionFeed((current) => [item, ...current].slice(0, 12));
      },
      onAssistantReply: (message) => {
        setMessages((current) => [...current, createMessage("assistant", message)]);
        pushTimeline("Assistant replied", message.slice(0, 80));
      },
      onSpeak: async (message) => {
        await speak(message);
        return true;
      },
      onError: (message) => {
        setVoiceError(message);
        setMicError(message);
      },
      onTyping: (value) => setTyping(value),
    });
  }

  const actionEngine = actionEngineRef.current;

  const currentQuestion = interviewQuestions[questionIndex % interviewQuestions.length];
  const interviewProgress = Math.min(100, Math.round(((questionIndex + 1) / interviewQuestions.length) * 100));
  const interviewFeedback = useMemo(() => {
    const notes = [];
    notes.push(interviewScore >= 84 ? "Strong answer structure and confident pace." : "Open with a concrete achievement and metric.");
    notes.push(interviewProgress > 50 ? "Anchor the next response in a real project example." : "Keep answers concise and outcome focused.");
    notes.push(interviewState === "running" ? "Maintain eye contact and a steady cadence." : "Press start when you are ready to rehearse.");
    return notes;
  }, [interviewProgress, interviewScore, interviewState]);

  const assistantStatus = isSpeaking
    ? "Speaking"
    : typing
    ? "Thinking"
    : isListening
    ? "Listening"
    : assistantListeningEnabled
    ? "Ready"
    : "Paused";

  const microphoneStatus = micPermission === "denied"
    ? "Mic denied"
    : assistantUnlocked
    ? isListening
      ? "Mic live"
      : "Mic armed"
    : "Mic locked";

  useEffect(() => {
    assistantListeningRef.current = assistantListeningEnabled;
  }, [assistantListeningEnabled]);

  useEffect(() => {
    assistantUnlockedRef.current = assistantUnlocked;
  }, [assistantUnlocked]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    try {
      localStorage.setItem("jarvis_voice_mode", voiceMode);
    } catch {
      /* ignore */
    }

    const activeVoice = speechService.setVoiceMode(voiceMode);
    setActiveVoiceSummary(speechService.getActiveVoiceSummary() || activeVoice?.name || "System voice");
  }, [speechService, voiceMode]);

  useEffect(() => {
    setSpeechSupported(Boolean(speechService.supported && micService.supported));
    speechService.primeVoices();
    setActiveVoiceSummary(speechService.getActiveVoiceSummary());
    micService.emitPermission();
  }, [micService, speechService]);

  useEffect(() => {
    assistantListeningRef.current = assistantListeningEnabled;
    if (!assistantUnlocked) {
      micService.stop();
      return;
    }

    if (assistantListeningEnabled) {
      micService.setAutoRestart(true);
      micService.start();
    } else {
      micService.stop();
    }
  }, [assistantListeningEnabled, assistantUnlocked, micService]);

  useEffect(() => {
    try {
      document.documentElement.dataset.theme = theme;
      localStorage.setItem("jarvis_theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, typing]);

  useEffect(() => {
    const handleOpenInterview = () => {
      setCollapsedInterview(false);
      setActiveDock("Interview");
      setActionFeed((current) => [
        { id: `sys-${Date.now()}`, text: "Opened interview mode", detail: "System action from voice command.", status: "done", timestamp: nowString(new Date()) },
        ...current,
      ].slice(0, 12));
    };

    const handleOpenNotes = () => {
      setActiveDock("Notes");
      composerRef.current?.focus();
    };

    const handleOpenCoding = () => {
      setActiveDock("Coding Practice");
    };

    const handleOpenSettings = () => {
      setSettingsOpen(true);
      setActiveDock("Settings");
    };

    window.addEventListener("jarvis:open-interview", handleOpenInterview);
    window.addEventListener("jarvis:open-notes", handleOpenNotes);
    window.addEventListener("jarvis:open-coding", handleOpenCoding);
    window.addEventListener("jarvis:open-settings", handleOpenSettings);

    return () => {
      window.removeEventListener("jarvis:open-interview", handleOpenInterview);
      window.removeEventListener("jarvis:open-notes", handleOpenNotes);
      window.removeEventListener("jarvis:open-coding", handleOpenCoding);
      window.removeEventListener("jarvis:open-settings", handleOpenSettings);
    };
  }, []);

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  useEffect(() => {
    if (messages.length === 1 && messages[0]?.text.includes("Welcome back")) {
      setMessages([createMessage("assistant", `Welcome back, ${userName}. Your AI operating system is online.`)]);
    }
  }, [userName]);

  useEffect(() => {
    if (interviewState !== "running") {
      window.clearInterval(interviewTimerRef.current);
      interviewTimerRef.current = null;
      return undefined;
    }

    interviewTimerRef.current = window.setInterval(() => {
      setQuestionIndex((current) => {
        const next = current + 1;
        if (next >= interviewQuestions.length) {
          setInterviewState("ended");
          setInterviewScore((score) => Math.min(98, score + 8));
          setTimeline((currentTimeline) => [
            createActivity("Interview completed", "Mock interview reached the review stage."),
            ...currentTimeline,
          ].slice(0, 8));
          return interviewQuestions.length - 1;
        }

        setInterviewScore((score) => Math.min(98, score + 2));
        setTimeline((currentTimeline) => [
          createActivity("Question advanced", `Moved to ${next} of ${interviewQuestions.length}.`),
          ...currentTimeline,
        ].slice(0, 8));
        return next;
      });
    }, 6000);

    return () => window.clearInterval(interviewTimerRef.current);
  }, [interviewState]);

  function pushNotification(title, detail) {
    setNotifications((current) => [createActivity(title, detail), ...current].slice(0, 5));
  }

  function pushTimeline(title, detail) {
    setTimeline((current) => [createActivity(title, detail), ...current].slice(0, 8));
  }

  function speak(text) {
    if (!assistantUnlockedRef.current) {
      return Promise.resolve(false);
    }

    return speechService.speak(text, {
      voiceMode,
      interrupt: true,
      rate: 1.03,
      pitch: 1.08,
      lang: "en-IN",
    });
  }

  function unlockAssistant() {
    assistantUnlockedRef.current = true;
    setAssistantUnlocked(true);
    setAssistantListeningEnabled(true);
    pushNotification("Assistant unlocked", "Voice mode has been enabled.");
    pushTimeline("Voice ready", "Assistant is prepared for speech commands.");
    speechService.cancel();
    speak(`Assistant online. Welcome back, ${userName}.`);
  }

  function startVoiceCapture() {
    if (!speechSupported || !micService.supported) {
      pushNotification("Voice unavailable", "This browser does not support voice capture.");
      return;
    }

    if (!assistantUnlocked) {
      unlockAssistant();
    }

    speechService.cancel();

    if (micService.isListening()) {
      micService.stop();
      return;
    }

    micService.setAutoRestart(true);
    micService.start();
  }

  async function sendMessage(command, meta = { source: "typed" }) {
    const nextCommand = (command || composer).trim();
    if (!nextCommand) return;

    const userMessage = createMessage("user", nextCommand);
    setMessages((current) => [...current, userMessage]);
    setComposer("");
    setLiveTranscript(nextCommand);
    speechService.cancel();
    pushTimeline(meta.source === "voice" ? "Voice command" : "Typed command", nextCommand);

    await actionEngine.runCommand(nextCommand);
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(composer, { source: "typed" });
  }

  function handleVoiceChange(event) {
    const mode = event.target.value || "auto";
    setVoiceMode(mode);
    speechService.setVoiceMode(mode);
  }

  function previewVoice() {
    const text = "Hello. I am your assistant.";
    assistantUnlockedRef.current = true;
    setAssistantUnlocked(true);
    speechService.cancel();
    speechService.speak(text, { voiceMode, interrupt: true }).catch(() => undefined);
  }

  function handlePhotoUpload() {
    fileInputRef.current?.click();
  }

  async function onPhotoSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const formData = new FormData();
    formData.append("assistantImage", file);
    formData.append("assistantName", assistantName);
    if (userData?.assistantImage) {
      formData.append("imageURL", userData.assistantImage);
    }

    try {
      const response = await axios.post(`${serverURL}/api/user/update-assistant-image`, formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });

      setUserData((current) => ({ ...current, ...response.data }));
      pushNotification("Photo updated", "Assistant portrait has been refreshed.");
      pushTimeline("Portrait updated", "Assistant image upload complete.");
    } catch (error) {
      pushNotification("Upload failed", error.response?.data?.message || "Could not upload the assistant image.");
    }
  }

  function handleInterview(action) {
    if (action === "start") {
      setInterviewState("running");
      setQuestionIndex(0);
      setInterviewScore(74);
      pushTimeline("Interview started", "Mock interview session is running.");
    }

    if (action === "pause") {
      setInterviewState((current) => (current === "running" ? "paused" : "running"));
      pushTimeline("Interview paused", "Session state has been toggled.");
    }

    if (action === "end") {
      setInterviewState("ended");
      setQuestionIndex(interviewQuestions.length - 1);
      pushTimeline("Interview ended", "Session has been closed.");
    }
  }

  function handleDockAction(label) {
    setActiveDock(label);
    if (label === "Settings") {
      setSettingsOpen((current) => !current);
      return;
    }
    if (label === "Interview") {
      setCollapsedInterview(false);
      return;
    }
    if (label === "Notes") {
      composerRef.current?.focus();
      setComposer((current) => current || "Capture a quick note for the agent.");
      return;
    }
    if (label === "Resume Review") {
      composerRef.current?.focus();
      setComposer("Review my resume and suggest improvements.");
      pushNotification("Resume Review", "Composer prepared for resume analysis.");
      return;
    }
    if (label === "Coding Practice") {
      composerRef.current?.focus();
      setComposer("Help me practice coding interview questions.");
      pushNotification("Coding Practice", "Composer prepared for coding practice.");
      return;
    }
    if (label === "AI Coach") {
      composerRef.current?.focus();
      setComposer("Act as my AI coach and help me improve.");
      pushNotification("AI Coach", "Composer prepared for coaching prompts.");
      return;
    }
    pushNotification(label, `${label} workspace opened.`);
  }

  function jumpToConversation() {
    messagesRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    composerRef.current?.focus();
  }

  const assistantImage = resolveAssistantImage(userData, serverURL, imageFallback);

  return (
    <div className="os-shell">
      <div className="particle-field" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, index) => (
          <span key={index} className={`particle particle-${(index % 6) + 1}`} />
        ))}
      </div>

      <header className="topbar panel-glass">
        <div className="topbar-brand">
          <div className="logo-mark">J</div>
          <div>
            <div className="topbar-title">Jarvis OS</div>
            <div className="topbar-subtitle">Premium AI assistant workspace</div>
          </div>
        </div>

        <div className="topbar-center">
          <span className="status-chip status-chip-live">
            <span className="status-dot" />
            {assistantStatus}
          </span>
          <span className="status-chip status-chip-muted">{microphoneStatus}</span>
          <span className="status-chip status-chip-muted">{timezone}</span>
        </div>

        <div className="topbar-actions">
          <button className="icon-button" type="button" onClick={() => setTheme((current) => (current === "neon" ? "void" : "neon"))} aria-label="Switch theme">
            {theme === "neon" ? <FiMoon /> : <FiSun />}
          </button>
          <button className="icon-button" type="button" onClick={() => setNotificationOpen((current) => !current)} aria-label="Notifications">
            <FiBell />
          </button>
          <button className="icon-button" type="button" onClick={() => setSettingsOpen((current) => !current)} aria-label="Settings">
            <FiSettings />
          </button>
          <button className="tablet-toggle" type="button" onClick={() => setCollapsedInterview((current) => !current)}>
            {collapsedInterview ? "Open interview" : "Collapse interview"}
          </button>
        </div>

        {notificationOpen && (
          <div className="dropdown-panel dropdown-notifications panel-glass">
            <div className="dropdown-title">Notification center</div>
            <div className="dropdown-list">
              {notifications.map((item) => (
                <div key={item.id} className="dropdown-item">
                  <div>
                    <div className="dropdown-item-title">{item.title}</div>
                    <div className="dropdown-item-detail">{item.detail}</div>
                  </div>
                  <span>{item.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {settingsOpen && (
          <div className="dropdown-panel dropdown-settings panel-glass">
            <div className="dropdown-title">Settings</div>
            <div className="settings-grid">
              <button type="button" className="settings-action" onClick={unlockAssistant}>
                Enable assistant
              </button>
              <button type="button" className="settings-action" onClick={() => setAssistantListeningEnabled((current) => !current)}>
                {assistantListeningEnabled ? "Pause mic" : "Resume mic"}
              </button>
              <button type="button" className="settings-action" onClick={() => navigate("/customize")}>Change photo</button>
              <button type="button" className="settings-action" onClick={() => setTheme((current) => (current === "neon" ? "void" : "neon"))}>
                Switch theme
              </button>
            </div>
          </div>
        )}
      </header>

      <main className={`dashboard-grid ${collapsedInterview ? "interview-collapsed" : ""}`}>
        <section className={`panel-glass os-panel interview-panel ${collapsedInterview ? "panel-hidden" : ""}`}>
          <div className="panel-header">
            <div>
              <div className="panel-kicker">Interview Studio</div>
              <h2 className="panel-title">Mock Interview</h2>
            </div>
            <span className="pill-pill">{interviewState.toUpperCase()}</span>
          </div>

          <div className="compact-row">
            <div className="compact-card">
              <span>Current question</span>
              <strong>{questionIndex + 1}/{interviewQuestions.length}</strong>
            </div>
            <div className="compact-card">
              <span>Score meter</span>
              <strong>{interviewScore}%</strong>
            </div>
          </div>

          <div className="progress-block">
            <div className="progress-label">
              <span>Interview progress</span>
              <span>{interviewProgress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${interviewProgress}%` }} />
            </div>
          </div>

          <div className="question-card">
            <span className="question-kicker">Next question</span>
            <p>{currentQuestion}</p>
          </div>

          <div className="feedback-stack">
            <div className="section-label">AI Feedback</div>
            {interviewFeedback.map((item) => (
              <div key={item} className="feedback-chip">
                {item}
              </div>
            ))}
          </div>

          <div className="action-row">
            <button className="action-button action-primary" type="button" onClick={() => handleInterview("start")}>Start</button>
            <button className="action-button action-secondary" type="button" onClick={() => handleInterview("pause")}>Pause</button>
            <button className="action-button action-secondary" type="button" onClick={() => handleInterview("end")}>End</button>
          </div>

          <div className="timeline-block">
            <div className="section-label">Activity timeline</div>
            <div className="timeline-list">
              {timeline.map((entry) => (
                <div key={entry.id} className="timeline-item">
                  <div>
                    <div className="timeline-title">{entry.title}</div>
                    <div className="timeline-detail">{entry.detail}</div>
                  </div>
                  <span>{entry.time}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel-glass os-panel assistant-panel">
          <div className="panel-header">
            <div>
              <div className="panel-kicker">AI Assistant</div>
              <h2 className="panel-title">{assistantName}</h2>
            </div>
            <span className={`mood-pill mood-${assistantStatus.toLowerCase()}`}>{assistantStatus}</span>
          </div>

          <div className="assistant-stage">
            <div className={`avatar-orbit ${isSpeaking ? "is-speaking" : assistantListeningEnabled ? "is-ready" : "is-paused"}`}>
              <img
                src={assistantImage}
                alt="assistant"
                className="assistant-avatar"
                onError={() => setImageFallback(true)}
              />
              <span className="avatar-ring avatar-ring-a" />
              <span className="avatar-ring avatar-ring-b" />
              <span className="avatar-ring avatar-ring-c" />
            </div>

            <div className="status-row">
              <span className="status-chip status-chip-muted">{assistantListeningEnabled ? "Mic armed" : "Mic paused"}</span>
              <span className="status-chip status-chip-live">{assistantUnlocked ? "Audio unlocked" : "Audio locked"}</span>
            </div>

            <div className="visualizer" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, index) => (
                <span
                  key={index}
                  className={`visualizer-bar ${isSpeaking ? "bar-animate" : isListening ? "bar-live" : "bar-idle"}`}
                  style={{ animationDelay: `${index * 0.06}s` }}
                />
              ))}
            </div>

            <div className="center-copy">
              <div className="center-title">Voice control orbit</div>
              <p>
                {assistantUnlocked
                  ? "Speak naturally to drive commands, generate replies, and keep the assistant in an always-on voice loop."
                  : "Unlock audio to activate the assistant, live mic control, and the glowing response ring."}
              </p>
            </div>

            <div className="center-actions">
              <button type="button" className="action-button action-primary" onClick={unlockAssistant}>
                {assistantUnlocked ? "Assistant enabled" : "Enable Assistant"}
              </button>
              <button type="button" className="action-button action-secondary" onClick={startVoiceCapture}>
                Voice input
              </button>
              <button type="button" className="action-button action-secondary" onClick={() => navigate("/customize")}>
                Change photo
              </button>
            </div>

            <div className="voice-control-card">
              <div className="section-label">Voice selection</div>
              <div className="voice-status-stack">
                <div className="status-chip status-chip-muted">
                  Current active voice: {activeVoiceSummary}
                </div>
                <div className="status-chip status-chip-live">
                  Speaking: {isSpeaking ? "Active" : "Idle"}
                </div>
              </div>
              <div className="voice-row">
                <select className="voice-mode-select" value={voiceMode} onChange={handleVoiceChange}>
                  {voiceModeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button type="button" className="voice-preview" onClick={previewVoice}>
                  Preview
                </button>
              </div>
            </div>

            <div className="transcript-card">
              <div className="section-label">Live transcript</div>
              <div className="transcript-text">{interimTranscript || liveTranscript}</div>
              {micError && <div className="status-chip status-chip-muted mt-3">{micError}</div>}
              {voiceError && <div className="status-chip status-chip-muted mt-2">{voiceError}</div>}
            </div>
          </div>
        </section>

        <section className="panel-glass os-panel conversation-panel">
          <div className="panel-header">
            <div>
              <div className="panel-kicker">Conversation Hub</div>
              <h2 className="panel-title">Live chat</h2>
            </div>
            <button className="tiny-button" type="button" onClick={jumpToConversation}>
              Focus composer
            </button>
          </div>

          <div className="chat-transcript card-soft">
            <div className="section-label">AI thinking</div>
            <div className={`thinking-line ${typing ? "active" : ""}`}>
              <span />
              <span />
              <span />
            </div>
            <div className="micro-status">{typing ? "Assistant is thinking..." : "Ready for the next command."}</div>
          </div>

          <div className="chat-transcript card-soft">
            <div className="section-label">Assistant action feed</div>
            <div className="action-feed-list">
              {actionFeed.map((item) => (
                <div key={item.id} className={`action-feed-item status-${item.status}`}>
                  <div className="action-feed-main">
                    <div className="action-feed-title">{item.text}</div>
                    {item.detail && <div className="action-feed-detail">{item.detail}</div>}
                  </div>
                  <div className="action-feed-meta">
                    <span>{item.status}</span>
                    <span>{item.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="message-stream" ref={messagesRef}>
            {messages.map((message) => (
              <div key={message.id} className={`message-row ${message.role === "user" ? "align-right" : "align-left"}`}>
                <div className={`message-bubble ${message.role === "user" ? "user-bubble" : "assistant-bubble"}`}>
                  <div className="message-meta">
                    <span>{message.role === "user" ? userName : assistantName}</span>
                    <span>{message.time}</span>
                  </div>
                  <div className="message-text">{message.text}</div>
                </div>
              </div>
            ))}

            {typing && (
              <div className="message-row align-left">
                <div className="message-bubble assistant-bubble typing-bubble">
                  <div className="message-meta">
                    <span>{assistantName}</span>
                    <span>typing</span>
                  </div>
                  <div className="typing-indicator">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chat-meta-grid">
            <div className="chat-meta-card">
              <div className="section-label">Real-time microphone</div>
              <div className="micro-status">{microphoneStatus}</div>
              <div className="micro-status">Permission: {micPermission}</div>
            </div>
            <div className="chat-meta-card">
              <div className="section-label">Current time</div>
              <div className="micro-status">{nowString(now)}</div>
              <div className="micro-status">Voice mode: {voiceMode}</div>
            </div>
          </div>

          <form className="composer" onSubmit={handleSubmit}>
            <button type="button" className="composer-icon" onClick={handlePhotoUpload} aria-label="Upload photo">
              <FiCamera />
            </button>
            <button type="button" className="composer-icon" onClick={startVoiceCapture} aria-label="Voice input">
              <FiMic />
            </button>
            <input
              ref={composerRef}
              value={composer}
              onChange={(event) => setComposer(event.target.value)}
              placeholder="Ask Jarvis, start a workflow, or type a note..."
              className="composer-input"
            />
            <button type="submit" className="composer-send" aria-label="Send message">
              <FiSend />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={onPhotoSelected} className="hidden-input" />
          </form>

          <div className="bottom-strip">
            <button type="button" className="dock-floating-button" onClick={jumpToConversation}>
              <FiMessageSquare />
              Chat
            </button>
          </div>
        </section>
      </main>

      <nav className="dock panel-glass">
        {quickActions.map((action) => {
          const Icon = action.icon;
          const isActive = activeDock === action.label;
          return (
            <button
              key={action.label}
              type="button"
              className={`dock-item ${isActive ? "active" : ""}`}
              onClick={() => handleDockAction(action.label)}
            >
              <Icon />
              <span>{action.label}</span>
            </button>
          );
        })}
      </nav>

      {!speechSupported && (
        <div className="speech-banner panel-glass">
          Voice input is not supported in this browser. Typed commands still work.
        </div>
      )}

      <button type="button" className="mobile-chat-fab" onClick={jumpToConversation}>
        <FiMessageSquare />
      </button>

      {assistantUnlocked && <div className={`audio-orbit-hint ${isSpeaking ? "active" : ""}`} aria-hidden="true" />}
    </div>
  );
}
