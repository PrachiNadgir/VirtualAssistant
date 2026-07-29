import React, { useContext, useState } from "react";
import { motion } from "framer-motion";
import { userDataContext } from "../Context/userContext";
import { IoArrowBackOutline } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const MotionDiv = motion.div;
const MotionButton = motion.button;

const Customize1 = () => {
  const {
    userData,
    BackendImage,
    selectedImage,
    serverURL,
    setUserData
  } = useContext(userDataContext);

  const [assistantName, setAssistantName] = useState(userData?.assistantName || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleUpdateAssistant = async () => {
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("assistantName", assistantName);

      if (BackendImage) {
        formData.append("assistantImage", BackendImage);
      } else {
        formData.append("imageURL", selectedImage);
      }

      const result = await axios.post(
        `${serverURL}/api/user/update-assistant-image`,
        formData,
        { withCredentials: true }
      );

      setUserData(result.data);
      setLoading(false);
      navigate("/");
    } catch (error) {
      console.log(error);
      if (error.response?.status === 401) {
        setUserData(null);
        setError("Your session expired. Please sign in again.");
        navigate("/signin");
      } else {
        setError(error.response?.data?.message || error.response?.data?.detail || "Unable to update interviewer.");
      }
      setLoading(false);
    }
  };

  return (
    <div className="setup-shell text-white">
      <button
        className="absolute left-6 top-6 rounded-2xl border border-white/10 bg-white/5 p-3 text-xl backdrop-blur"
        onClick={() => navigate("/customize")}
        aria-label="Back"
      >
        <IoArrowBackOutline />
      </button>

      <MotionDiv
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="setup-card flex flex-col items-center gap-5 text-center"
      >
        <p className="text-sm uppercase tracking-[0.16em] text-[#95A3C2]">Interviewer identity</p>
        <h1>Name your <span>interviewer</span></h1>
        <input
          type="text"
          placeholder="Interviewer name"
          className="setup-input"
          value={assistantName}
          onChange={(e) => setAssistantName(e.target.value)}
          required
        />

        {error && <p className="rounded-2xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}

        {assistantName && (
          <MotionButton
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="setup-primary w-full"
            disabled={loading}
            onClick={handleUpdateAssistant}
          >
            {loading ? "Saving..." : "Launch interview prep"}
          </MotionButton>
        )}
      </MotionDiv>
    </div>
  );
};

export default Customize1;
