import React, { useState, useContext } from "react";
import { IoEye, IoEyeOff } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { userDataContext } from "../Context/userContext";
import axios from "axios";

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

    const normalizedEmail = email.trim();

    try {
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
      console.log(error);
      setUserData(null);
      const status = error.response?.status;
      const backendMessage = error.response?.data?.message;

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
    <div className="min-h-screen bg-black px-4 py-8 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center justify-center">
        <div className="panel-glass grid w-full overflow-hidden rounded-[2rem] lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative hidden min-h-[32rem] flex-col justify-between overflow-hidden p-10 lg:flex">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(139,92,246,0.32),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(66,200,255,0.18),transparent_28%)]" />
            <div className="relative z-10 space-y-4">
              <div className="logo-mark">J</div>
              <div className="topbar-title">Jarvis OS Secure Access</div>
              <div className="topbar-subtitle max-w-md">
                Step into a neon command surface built for voice, interview coaching, and high-speed AI workflows.
              </div>
            </div>
            <div className="relative z-10 space-y-3 text-sm text-[rgba(226,232,255,0.76)]">
              <div className="status-chip status-chip-live w-fit">
                <span className="status-dot" />
                Voice mode ready
              </div>
              <p>Authenticate to continue into the assistant cockpit, dashboard, and conversation hub.</p>
            </div>
          </div>

          <form className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-10" onSubmit={handleSignin}>
            <div className="space-y-2">
              <div className="panel-kicker">Access panel</div>
              <h1 className="text-3xl font-semibold tracking-wide sm:text-4xl">
                Sign in to <span className="text-cyan-300">Virtual Assistant</span>
              </h1>
              <p className="max-w-md text-sm text-[rgba(226,232,255,0.72)]">
                Continue into your AI operating system with voice, interview, and command controls.
              </p>
            </div>

            <input
              type="email"
              placeholder="Email"
              className="w-full rounded-2xl border border-white/10 bg-black/50 px-5 py-4 text-white outline-none placeholder:text-white/35 focus:border-cyan-400/50"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div className="relative w-full">
              <input
                type={showpassword ? "text" : "password"}
                placeholder="Password"
                className="w-full rounded-2xl border border-white/10 bg-black/50 px-5 py-4 pr-14 text-white outline-none placeholder:text-white/35 focus:border-cyan-400/50"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              {!showpassword ? (
                <IoEye
                  className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 cursor-pointer text-white/75"
                  onClick={() => setshowpassword(true)}
                />
              ) : (
                <IoEyeOff
                  className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 cursor-pointer text-white/75"
                  onClick={() => setshowpassword(false)}
                />
              )}
            </div>

            {err && <p className="text-sm text-rose-300">*{err}</p>}

            <button
              className="action-button action-primary mt-1 w-full"
              disabled={loading}
            >
              {loading ? "Loading..." : "Sign In"}
            </button>

            <p className="cursor-pointer text-center text-sm text-[rgba(226,232,255,0.78)]" onClick={() => navigate("/signup")}>
              Want to create a new account? <span className="font-semibold text-cyan-300">Sign up</span>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signin;
