import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiActivity,
  FiCheck,
  FiChevronLeft,
  FiCommand,
  FiGithub,
  FiGlobe,
  FiLinkedin,
  FiMic,
  FiMonitor,
  FiMusic,
  FiPause,
  FiPlay,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiSettings,
  FiUser,
  FiVolume2,
  FiYoutube,
  FiZap,
} from "react-icons/fi";
import { userDataContext } from "../Context/userContext";
import JarvisControl from "../Components/JarvisControl";

const services = [
  { name: "GitHub", icon: FiGithub },
  { name: "YouTube", icon: FiYoutube },
  { name: "LinkedIn", icon: FiLinkedin },
  { name: "Azure", icon: FiActivity },
  { name: "Cloudinary", icon: FiZap },
  { name: "Browser", icon: FiGlobe },
  { name: "Local Files", icon: FiMonitor },
];

const suggestions = [
  "Open GitHub",
  "Search YouTube",
  "Play music",
  "Open LinkedIn",
  "Open resume",
  "Search Google",
];

const timelineVariants = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1 },
};

const resolveTask = (type, userinput, response) => {
  if (type?.includes("youtube")) {
    return {
      kind: "YouTube",
      title: userinput || "YouTube",
      subtitle: response || "Ready to open media",
      icon: FiYoutube,
      accent: "#ff5d7d",
      hints: ["Play the first result", "Search ambient focus", "Open YouTube"],
    };
  }

  if (type?.includes("google") || type?.includes("browser") || type?.includes("open")) {
    return {
      kind: "Browser",
      title: userinput || "Browser",
      subtitle: response || "Browser command prepared",
      icon: FiGlobe,
      accent: "#52C6FF",
      hints: ["Search React documentation", "Open LinkedIn", "Refresh page"],
    };
  }

  if (type === "get-time" || type === "get-date" || type === "get-day" || type === "get-month") {
    return {
      kind: "System",
      title: "Time intelligence",
      subtitle: response || "Temporal result ready",
      icon: FiActivity,
      accent: "#42F5A7",
      hints: ["What time is it?", "What day is tomorrow?", "Show today date"],
    };
  }

  return {
    kind: "Assistant",
    title: "Voice OS ready",
    subtitle: response || "Awaiting your next command",
    icon: FiCommand,
    accent: "#6C7DFF",
    hints: ["Open GitHub", "Pause music", "Search Google"],
  };
};

const MotionAside = motion.aside;
const MotionDiv = motion.div;

const getApiErrorMessage = (error) => {
  const data = error.response?.data;
  return data?.message || data?.error || data?.details || error.message || "Server error";
};

const HomePage = () => {
  const { userData, serverURL } = useContext(userDataContext);

  const timezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";

  const [userText, setUserText] = useState("");
  const [aiText, setAiText] = useState("");
  const [aiSources, setAiSources] = useState([]);
  const [typedCommand, setTypedCommand] = useState("");
  const [listening, setListening] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [voiceState, setVoiceState] = useState("Idle");
  const [processing, setProcessing] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [toast, setToast] = useState(null);
  const [activeTask, setActiveTask] = useState(resolveTask());
  const [showSuggestions, setShowSuggestions] = useState(true);

  const recognitionRef = useRef(null);
  const isSpeakingRef = useRef(false);
  const audioUnlockedRef = useRef(false);
  const micEnabledRef = useRef(false);
  const processingCommandRef = useRef(false);
  const recognitionActiveRef = useRef(false);
  const restartTimeoutRef = useRef(null);

  const assistantName = userData?.assistantName || "GOJO";
  const status = listening ? "Listening" : processing ? "Thinking" : voiceState;

  const addTimeline = useCallback((entry) => {
    setTimeline((items) => [
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        time: new Intl.DateTimeFormat([], { hour: "2-digit", minute: "2-digit" }).format(new Date()),
        ...entry,
      },
      ...items,
    ].slice(0, 8));
  }, []);

  const pushToast = useCallback((message) => {
    setToast({ id: Date.now(), message });
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const startListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition || recognitionActiveRef.current) return;

    try {
      recognition.start();
    } catch (err) {
      console.warn("Speech recognition start failed:", err);
    }
  }, []);

  const unlockAudio = () => {
    const u = new SpeechSynthesisUtterance("Assistant activated");
    window.speechSynthesis.speak(u);
    audioUnlockedRef.current = true;
    micEnabledRef.current = true;
    setAudioUnlocked(true);
    setVoiceState("Listening");
    startListening();
  };

  const speak = useCallback((text) => {
    if (!text || !audioUnlockedRef.current) return;

    isSpeakingRef.current = true;
    setVoiceState("Speaking");

    try {
      recognitionRef.current?.stop();
    } catch (err) {
      console.warn("Recognition stop failed", err);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onend = () => {
      isSpeakingRef.current = false;
      setVoiceState("Idle");
      if (micEnabledRef.current) {
        startListening();
      }
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [startListening]);

  const handleCommand = useCallback(async (command) => {
    const normalizedCommand = command.toLowerCase().trim();
    if (["stop listening", "stop voice", "mute microphone", "turn off microphone"].includes(normalizedCommand)) {
      micEnabledRef.current = false;
      setListening(false);
      setVoiceState("Idle");
      try {
        recognitionRef.current?.stop();
      } catch (err) {
        console.warn("Recognition stop failed", err);
      }
      setAiText("Voice mode stopped. Tap the microphone when you want me again.");
      setAiSources([]);
      pushToast("Voice mode stopped");
      return;
    }

    try {
      processingCommandRef.current = true;
      setProcessing(true);
      setVoiceState("Thinking");
      setShowSuggestions(false);
      setAiSources([]);
      addTimeline({ speaker: "You", text: command, state: "Command received" });

      const res = await axios.post(
        `${serverURL}/api/user/asktoassistant`,
        { command, timezone },
        { withCredentials: true }
      );

      const { response, type, userinput, targetUrl: responseTargetUrl, sources = [] } = res.data || {};

      if (!response) {
        speak("Sorry, I did not understand.");
        return;
      }

      setAiText(response);
      setAiSources(Array.isArray(sources) ? sources : []);
      setActiveTask(resolveTask(type, userinput, response));
      addTimeline({ speaker: assistantName, text: response, state: "Done" });
      speak(response);

      const query = encodeURIComponent(userinput || "");
      let targetUrl = "";

      if (type === "open-url" && responseTargetUrl) {
        targetUrl = responseTargetUrl;
      } else if (type === "google-search") {
        targetUrl = query ? `https://www.google.com/search?q=${query}` : "https://www.google.com";
      } else if (type === "youtube-open") {
        targetUrl = "https://www.youtube.com";
      } else if (type === "youtube-search") {
        targetUrl = `https://www.youtube.com/results?search_query=${query}`;
      } else if (type === "youtube-play") {
        targetUrl = res.data?.playUrl ? res.data.playUrl : `https://www.youtube.com/results?search_query=${query}`;
      } else if (type === "calculator-open") {
        targetUrl = "https://www.online-calculator.com/";
      } else if (type === "instagram-open") {
        targetUrl = "https://www.instagram.com/";
      } else if (type === "facebook-open") {
        targetUrl = "https://www.facebook.com/";
      } else if (type === "weather-show") {
        targetUrl = "https://www.weather.com/";
      }

      if (targetUrl) {
        setVoiceState("Executing");
        const newWindow = window.open(targetUrl, "_blank");
        if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
          pushToast("Opening in this tab");
          window.location.assign(targetUrl);
        } else {
          pushToast(`${userinput || "Command"} opened`);
        }
      }
    } catch (err) {
      const message = getApiErrorMessage(err);
      console.error("API error:", err.response?.data || err.message);
      setAiText(message);
      setAiSources([]);
      pushToast(message);
      speak(message);
    } finally {
      processingCommandRef.current = false;
      setProcessing(false);
      setVoiceState((current) => current === "Executing" ? "Idle" : current);
    }
  }, [addTimeline, assistantName, pushToast, serverURL, speak, timezone]);

  const handleTypedSubmit = (e) => {
    e.preventDefault();
    const command = typedCommand.trim();
    if (!command) return;

    setUserText(command);
    setTypedCommand("");
    handleCommand(command);
  };

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      recognitionActiveRef.current = true;
      setListening(true);
      setVoiceState("Listening");
    };

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript.trim();
      setUserText(transcript);
      try {
        recognition.stop();
      } catch (err) {
        console.warn("Recognition stop failed", err);
      }
      recognitionActiveRef.current = false;
      handleCommand(transcript);
    };

    recognition.onend = () => {
      recognitionActiveRef.current = false;
      setListening(false);

      if (micEnabledRef.current && !isSpeakingRef.current && !processingCommandRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = setTimeout(() => {
          if (!recognitionActiveRef.current) {
            startListening();
          }
        }, 1000);
      }
    };

    recognition.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") {
        return;
      }

      console.error("Mic error:", e.error);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        try {
          recognition.stop();
        } catch (err) {
          console.warn("Recognition stop failed", err);
        }
        recognitionActiveRef.current = false;
        micEnabledRef.current = false;
        setSpeechSupported(false);
        setVoiceState("Idle");
      }
    };

    return () => {
      micEnabledRef.current = false;
      try {
        recognition.stop();
      } catch (err) {
        console.warn("Recognition stop failed", err);
      }
      clearTimeout(restartTimeoutRef.current);
    };
  }, [handleCommand, startListening]);

  const OrbIcon = activeTask.icon;
  const displayText = useMemo(() => {
    if (listening) return userText ? `"${userText}"` : "Listening...";
    if (voiceState === "Thinking") return aiText ? `"${aiText}"` : "Thinking...";
    if (voiceState === "Speaking") return aiText ? `"${aiText}"` : "Speaking...";
    if (voiceState === "Executing") return "Executing command...";
    return aiText || "Say something or type a command...";
  }, [aiText, listening, userText, voiceState]);

  return (
    <div className="gojo-shell min-h-screen overflow-hidden text-[#F7FAFC]">
      <div className="gojo-ambient" />
      <AnimatePresence>
        {toast && (
          <MotionDiv
            key={toast.id}
            initial={{ opacity: 0, y: -18, x: 18 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: -18, x: 18 }}
            className="gojo-toast"
          >
            <FiCheck />
            <span>{toast.message}</span>
          </MotionDiv>
        )}
      </AnimatePresence>

      <header className="gojo-topbar">
        <div className="gojo-brand">
          <span className="gojo-logo">G</span>
          <div>
            <strong>GOJO</strong>
            <small>AI Operating System</small>
          </div>
        </div>
        <div className="gojo-status-pill">
          <span className={`status-dot ${status.toLowerCase()}`} />
          {status}
        </div>
        <div className="gojo-top-actions">
          <span className="connection"><FiCheck /> Connected</span>
          <button aria-label="Settings"><FiSettings /></button>
          <button aria-label="Profile"><FiUser /></button>
        </div>
      </header>

      <main className="gojo-workspace">
        <MotionAside
          animate={{ width: sidebarOpen ? 260 : 78 }}
          className="gojo-sidebar glass-panel"
        >
          <button className="collapse-btn" onClick={() => setSidebarOpen((open) => !open)} aria-label="Toggle connected services">
            <FiChevronLeft className={sidebarOpen ? "" : "rotate-180"} />
          </button>
          <div className="panel-title">{sidebarOpen ? "Connected Services" : "Links"}</div>
          <div className="service-list">
            {services.map((service) => (
              <MotionDiv whileHover={{ y: -2 }} className="service-item" key={service.name}>
                {React.createElement(service.icon)}
                {sidebarOpen && <span>{service.name}</span>}
                <i />
              </MotionDiv>
            ))}
          </div>
        </MotionAside>

        <section className="gojo-core">
          <MotionDiv
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`orb-stage ${voiceState.toLowerCase()}`}
          >
            <MotionDiv className="orb-ring ring-one" animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }} />
            <MotionDiv className="orb-ring ring-two" animate={{ rotate: -360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }} />
            <MotionDiv
              className="gojo-orb"
              animate={{ scale: listening ? [1, 1.08, 1] : [1, 1.025, 1] }}
              transition={{ duration: listening ? 1.4 : 3.4, repeat: Infinity, ease: "easeInOut" }}
            >
              {userData?.assistantImage ? <img src={userData.assistantImage} alt="assistant" /> : <OrbIcon />}
              <div className="orb-shine" />
            </MotionDiv>
            <div className="orb-ripple one" />
            <div className="orb-ripple two" />
            <div className="particle p1" />
            <div className="particle p2" />
            <div className="particle p3" />
          </MotionDiv>

          <MotionDiv className="transcript-card glass-panel" layout>
            <span>{status}</span>
            <h1>{assistantName}</h1>
            <p>{displayText}</p>
            {aiSources.length > 0 && (
              <div className="answer-sources" aria-label="Answer sources">
                {aiSources.map((source) => (
                  <a key={source.uri} href={source.uri} target="_blank" rel="noreferrer">
                    {source.title || "Source"}
                  </a>
                ))}
              </div>
            )}
          </MotionDiv>

          <AnimatePresence>
            {showSuggestions && (
              <MotionDiv
                className="suggestions"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
              >
                {suggestions.map((item) => (
                  <button key={item} onClick={() => { setUserText(item); handleCommand(item); }}>
                    {item}
                  </button>
                ))}
              </MotionDiv>
            )}
          </AnimatePresence>

          <form className="command-bar" onSubmit={handleTypedSubmit}>
            <button type="button" onClick={audioUnlocked ? startListening : unlockAudio} aria-label="Microphone">
              <FiMic />
            </button>
            <input
              value={typedCommand}
              onChange={(e) => setTypedCommand(e.target.value)}
              placeholder={speechSupported ? "Say something or type a command..." : "Type a command..."}
            />
            <FiCommand className="keyboard-icon" />
            <button type="submit" aria-label="Send command">
              <FiSend />
            </button>
          </form>

          {!audioUnlocked && speechSupported && (
            <button className="voice-enable" onClick={unlockAudio}>
              <FiMic /> Enable voice mode
            </button>
          )}
        </section>

        <aside className="gojo-context glass-panel">
          <div className="context-head">
            <div className="task-icon" style={{ color: activeTask.accent }}><OrbIcon /></div>
            <div>
              <span>{activeTask.kind}</span>
              <h2>{activeTask.title}</h2>
            </div>
          </div>
          <p className="context-copy">{activeTask.subtitle}</p>

          <div className="media-preview">
            <div className="album-art"><FiMusic /></div>
            <div className="media-meta">
              <strong>{activeTask.kind === "YouTube" ? activeTask.title : "Voice session"}</strong>
              <span>{activeTask.kind === "YouTube" ? "Ready in browser" : "GOJO workspace"}</span>
            </div>
            <div className="progress"><span /></div>
            <div className="media-controls">
              <button aria-label="Previous"><FiRefreshCw /></button>
              <button aria-label="Play"><FiPlay /></button>
              <button aria-label="Pause"><FiPause /></button>
              <button aria-label="Volume"><FiVolume2 /></button>
            </div>
          </div>

          <div className="voice-hints">
            <span>Try saying</span>
            {activeTask.hints.map((hint) => <button key={hint} onClick={() => { setUserText(hint); handleCommand(hint); }}>{hint}</button>)}
          </div>

          <div className="timeline-wrap">
            <div className="panel-title">Timeline</div>
            <AnimatePresence initial={false}>
              {timeline.length === 0 ? (
                <MotionDiv className="timeline-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <FiSearch /> Awaiting first command
                </MotionDiv>
              ) : timeline.map((item) => (
                <MotionDiv
                  key={item.id}
                  variants={timelineVariants}
                  initial="hidden"
                  animate="show"
                  exit="hidden"
                  className="timeline-card"
                >
                  <time>{item.time}</time>
                  <strong>{item.speaker}</strong>
                  <p>{item.text}</p>
                  <span><FiCheck /> {item.state}</span>
                </MotionDiv>
              ))}
            </AnimatePresence>
          </div>

          <JarvisControl />
        </aside>
      </main>
    </div>
  );
};

export default HomePage;












