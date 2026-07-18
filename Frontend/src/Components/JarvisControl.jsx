import React, { useState, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiCommand, FiSend, FiTerminal } from "react-icons/fi";
import { userDataContext } from "../Context/userContext";

const MotionDiv = motion.div;

export default function JarvisControl() {
  const { serverURL } = useContext(userDataContext);
  const [cmd, setCmd] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");

  const sendCommand = async () => {
    if (!cmd.trim()) return;
    setLoading(true);
    setResponse("");
    setError("");
    try {
      const base = serverURL || "";
      const res = await fetch(base + "/api/jarvis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      setResponse(json.output || "No output");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionDiv className="jarvis-card" whileHover={{ y: -2 }}>
      <div className="jarvis-head">
        <span><FiTerminal /></span>
        <div>
          <strong>Local Command</strong>
          <small>Secure tool bridge</small>
        </div>
      </div>
      <div className="jarvis-input-row">
        <FiCommand />
        <input
          aria-label="Jarvis command"
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendCommand();
          }}
          placeholder="Run a local command"
        />
        <button onClick={sendCommand} disabled={loading} aria-label="Send local command">
          <FiSend />
        </button>
      </div>
      <AnimatePresence>
        {(response || error) && (
          <MotionDiv
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className={error ? "jarvis-result error" : "jarvis-result"}
          >
            {error || response}
          </MotionDiv>
        )}
      </AnimatePresence>
    </MotionDiv>
  );
}


