import React, { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { userDataContext } from "../Context/userContext";
import voicegif1 from "../assets/voicegif1.gif";
import voicegif2 from "../assets/voicegif2.gif";

const HomePage = () => {
  const { userData, serverURL } = useContext(userDataContext);

  const timezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";

  const [userText, setUserText] = useState("");
  const [aiText, setAiText] = useState("");
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef(null);
  const isSpeakingRef = useRef(false);
  const audioUnlockedRef = useRef(false);

  
  const unlockAudio = () => {
    const u = new SpeechSynthesisUtterance("Assistant activated");
    window.speechSynthesis.speak(u);
    audioUnlockedRef.current = true;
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
    };
    

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  
  const handleCommand = async (command) => {
    try {
      console.log("📡 Sending:", command);

      const res = await axios.post(
        `${serverURL}/api/user/asktoassistant`,
        { command,
         timezone,
        },
        { withCredentials: true }
      );

      console.log("🧠 Reply:", res.data?.response);

      const { response, type, userinput } = res.data || {};
      if (!response) {
        speak("Sorry, I did not understand.");
        return;
      }
     
      const query = encodeURIComponent(userinput || "");

      if (type === "google-search") {
        window.open(`https://www.google.com/search?q=${query}`, "_blank");
      }
      if (type === "youtube-search" || type === "youtube-play") {
        window.open(`https://www.youtube.com/results?search_query=${query}`, "_blank");
      }
      if (type === "calculator-open") {
        window.open("https://www.online-calculator.com/", "_blank");
      }
      if (type === "instagram-open") {
        window.open("https://www.instagram.com/", "_blank");
      }
      if (type === "facebook-open") {
        window.open("https://www.facebook.com/", "_blank");
      }
      if (type === "weather-show") {
        window.open("https://www.weather.com/", "_blank");
      }

   

      setAiText(res.data.response);
      speak(res.data.response);
    } catch (err) {
      console.error("❌ API error:", err);
      speak("Server error.");
    }
  };

  
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false; 
    recognition.interimResults = false;

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      console.log("🎤 Listening...");
      setListening(true);
    };

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript.trim();
      console.log("🗣 USER SAID:", transcript);

      setUserText(transcript);
      recognition.stop(); 
      handleCommand(transcript);
    };

    recognition.onend = () => {
      recognition.start();
      recognition.continuous=true
      console.log("🎧 Mic stopped");
      setListening(false);

     
      if (!isSpeakingRef.current) {
        setTimeout(() => {
          try {
            recognition.start();
            console.log("🎤 Mic restarted");
          } catch {}
        }, 1000);
      }
    };

    recognition.onerror = (e) => {
      console.error("🎤 Mic error:", e.error);
    };

    recognition.start();

    return () => recognition.stop();
  }, []);

  return (
    <div className="w-full h-screen bg-black flex flex-col items-center justify-center gap-4">

      {!audioUnlockedRef.current && (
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
        <img src={voicegif1} className="w-48" />
      ) : (
        <img src={voicegif2} className="w-48" />
      )}

      <h2 className="text-white text-center px-4">
        {userText || aiText}
      </h2>
    </div>
  );
};

export default HomePage;
