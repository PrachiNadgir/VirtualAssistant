import React, { useState, useContext } from "react";
import { motion } from "framer-motion";
import { IoEye, IoEyeOff } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { userDataContext } from "../Context/userContext";
import axios from "axios";

const MotionForm = motion.form;

const getAuthErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (typeof data?.message === "string") return data.message;
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((item) => item.msg).filter(Boolean).join(", ") || fallback;
  }

  return fallback;
};

const Signin = () => {
  const [showpassword, setshowpassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setloading] = useState(false);
  const [err, seterr] = useState("");

  const navigate = useNavigate();
  const { serverURL, setUserData } = useContext(userDataContext);

  const handleSignin = async (e) => {
    e.preventDefault();
    if (loading) return;

    seterr("");
    setloading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await axios.post(
        `${serverURL}/api/auth/login`,
        { email: normalizedEmail, password },
        { withCredentials: true }
      );

      setUserData(result.data);
      if (!result.data.assistantName || !result.data.assistantImage) {
        navigate("/customize");
      } else {
        navigate("/");
      }
    } catch (error) {
      setUserData(null);
      const status = error.response?.status;
      const backendMessage = getAuthErrorMessage(error, "");

      if (status === 400) {
        seterr(backendMessage || "Invalid email or password");
      } else if (status === 401) {
        seterr("Unauthorized. Please sign in again.");
      } else if (status === 503) {
        seterr("Authentication service is temporarily unavailable.");
      } else {
        seterr(backendMessage || "Signin failed");
      }
    } finally {
      setloading(false);
    }
  };

  return (
    <div className="auth-shell">
      <MotionForm
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="auth-card flex flex-col gap-4"
        onSubmit={handleSignin}
      >
        <div>
          <p className="mb-3 text-sm uppercase tracking-[0.16em] text-[#95A3C2]">Interview prep access</p>
          <h1>Sign in to <span>your platform</span></h1>
        </div>

        <input
          type="email"
          placeholder="Email"
          className="auth-input"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="relative">
          <input
            type={showpassword ? "text" : "password"}
            placeholder="Password"
            className="auth-input pr-14"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            type="button"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-xl text-white/80"
            onClick={() => setshowpassword((show) => !show)}
            aria-label="Toggle password visibility"
          >
            {showpassword ? <IoEyeOff /> : <IoEye />}
          </button>
        </div>

        {err && <p className="rounded-2xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}

        <button className="auth-primary mt-2" disabled={loading}>
          {loading ? "Connecting..." : "Sign In"}
        </button>

        <p className="text-center text-sm text-[#95A3C2]">
          New here?{" "}
          <button type="button" className="font-semibold text-[#52C6FF]" onClick={() => navigate("/signup")}>
            Create account
          </button>
        </p>
      </MotionForm>
    </div>
  );
};

export default Signin;
