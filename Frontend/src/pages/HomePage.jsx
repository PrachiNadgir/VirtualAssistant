import React, { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { userDataContext } from "../Context/userContext";
import voicegif1 from "../assets/voicegif1.gif";
import voicegif2 from "../assets/voicegif2.gif";
import JarvisControl from "../Components/JarvisControl";

const HomePage = () => {
  const { userData, serverURL } = useContext(userDataContext);

  const timezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";

  const [userText, setUserText] = useState("");
  const [aiText, setAiText] = useState("");
  const [typedCommand, setTypedCommand] = useState("");
  const [listening, setListening] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const recognitionRef = useRef(null);
  const isSpeakingRef = useRef(false);
  const audioUnlockedRef = useRef(false);
  const micEnabledRef = useRef(false);
  const processingCommandRef = useRef(false);
  const recognitionActiveRef = useRef(false);
  const restartTimeoutRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  const startListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition || recognitionActiveRef.current) return;

    try {
      recognition.start();
    } catch (err) {
      console.warn("Speech recognition start failed:", err);
    }
  };

  
  const unlockAudio = () => {
    const u = new SpeechSynthesisUtterance("Assistant activated");
    window.speechSynthesis.speak(u);
    audioUnlockedRef.current = true;
    micEnabledRef.current = true;
    setAudioUnlocked(true);
    startListening();
    console.log("🔓 Audio unlocked");
  };

  
  const speak = (text) => {
    if (!text || !audioUnlockedRef.current) return;

    console.log("🔊 SPEAK:", text);
    isSpeakingRef.current = true;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";



    
    utterance.onend = () => {
      console.log("✅ Speech ended");
      isSpeakingRef.current = false;
      if (micEnabledRef.current) {
        startListening();
      }
    };
    

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  
const handleCommand = async (command) => {
    try {
      console.log("📡 Sending:", command);
      processingCommandRef.current = true;

      const res = await axios.post(
        `${serverURL}/api/user/asktoassistant`,
        { command, timezone },
        { withCredentials: true }
      );

      console.log("🧠 Reply:", res.data?.response);

      // Destructure variables safely from response payload
      const { response, type, userinput } = res.data || {};
      
      if (!response) {
        speak("Sorry, I did not understand.");
        return;
      }

      setAiText(response);
      speak(response);

      // Clean up the query parameter for safe URL routing
      const query = encodeURIComponent(userinput || "");
      let targetUrl = "";

      // 1. Process and evaluate Intent types 
      if (type === "google-search") {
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

      // 2. Execute window opening if targetUrl matches an action
      if (targetUrl) {
        const newWindow = window.open(targetUrl, "_blank");
        if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
          console.warn("Popup blocked by browser setting.");
          speak("Please allow pop-ups for this website so I can open tabs for you.");
        }
      }

    } catch (err) {
      console.error("❌ API error:", err);
      speak("Server error.");
    } finally {
      processingCommandRef.current = false;
    }
  };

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
      console.log("🎤 Listening...");
      setListening(true);
    };

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript.trim();
      console.log("🗣 USER SAID:", transcript);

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
      console.log("🎧 Mic stopped");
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

      console.error("🎤 Mic error:", e.error);
      // common fatal errors: not-allowed, service-not-allowed
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        try {
          recognition.stop();
        } catch (err) {
          console.warn("Recognition stop failed", err);
        }
        recognitionActiveRef.current = false;
        micEnabledRef.current = false;
        setSpeechSupported(false);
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
  }, []);


  return (
    <div className="w-full h-screen bg-black flex flex-col items-center justify-center gap-4">

      {!audioUnlocked && (
        <button
          onClick={unlockAudio}
          className="absolute top-5 bg-green-600 text-white px-4 py-2 rounded"
        >
          Enable Assistant
        </button>
      )}

      <img
        src={userData?.assistantImage}
        className="w-60 h-80 object-cover rounded-xl"
        alt="assistant"
      />

      <h1 className="text-white text-xl">
        I'm {userData?.assistantName}
      </h1>

      {listening ? (
        <img src={voicegif1} className="w-48" alt="listening" />
      ) : (
        <img src={voicegif2} className="w-48" alt="idle voice" />
      )}

      <h2 className="text-white text-center px-4">
        {userText || aiText}
      </h2>

      {!speechSupported && (
        <form onSubmit={handleTypedSubmit} className="flex gap-2 w-[90%] max-w-130">
          <input
            value={typedCommand}
            onChange={(e) => setTypedCommand(e.target.value)}
            placeholder="Type a command"
            className="flex-1 rounded px-4 py-3 text-white bg-zinc-900 border border-zinc-700 outline-none"
          />
          <button className="bg-white text-black px-5 rounded font-semibold">
            Send
          </button>
        </form>
      )}
      <JarvisControl />
    </div>
  );
};

export default HomePage;
