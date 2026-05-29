import React, { useState, useContext } from "react";
import { IoEye, IoEyeOff } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { userDataContext } from "../Context/userContext";
import axios from "axios";

const Signup = () => {
  const navigate = useNavigate();

  const { serverURL, setUserData } = useContext(userDataContext);

  const [showpassword, setshowpassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setloading] = useState(false);
  const [err, seterr] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();
    seterr("");
    setloading(true);

    try {
      const result = await axios.post(
        `${serverURL}/api/auth/signup`,
        { name, email, password },
        { withCredentials: true }
      );

      setUserData(result.data);
      navigate("/customize");
    } catch (error) {
      setUserData(null);
      seterr(error.response?.data?.message || "Signup failed");
    } finally {
      setloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black px-4 py-8 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center justify-center">
        <div className="panel-glass grid w-full overflow-hidden rounded-[2rem] lg:grid-cols-[0.95fr_1.05fr]">
          <form className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-10" onSubmit={handleSignup}>
            <div className="space-y-2">
              <div className="panel-kicker">Create account</div>
              <h1 className="text-3xl font-semibold tracking-wide sm:text-4xl">
                Register for <span className="text-cyan-300">Virtual Assistant</span>
              </h1>
              <p className="max-w-md text-sm text-[rgba(226,232,255,0.72)]">
                Build your workspace, unlock the dashboard, and configure your assistant.
              </p>
            </div>

            <input
              type="text"
              placeholder="Enter your name"
              className="w-full rounded-2xl border border-white/10 bg-black/50 px-5 py-4 text-white outline-none placeholder:text-white/35 focus:border-cyan-400/50"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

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

            <button className="action-button action-primary mt-1 w-full" disabled={loading}>
              {loading ? "Loading..." : "Sign Up"}
            </button>

            <p className="cursor-pointer text-center text-sm text-[rgba(226,232,255,0.78)]" onClick={() => navigate("/signin")}>
              Already have an account? <span className="font-semibold text-cyan-300">Sign in</span>
            </p>
          </form>

          <div className="relative hidden min-h-[32rem] flex-col justify-between overflow-hidden p-10 lg:flex">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(66,200,255,0.24),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(139,92,246,0.28),transparent_30%)]" />
            <div className="relative z-10 space-y-4">
              <div className="logo-mark">J</div>
              <div className="topbar-title">Welcome to the command layer</div>
              <div className="topbar-subtitle max-w-md">
                Build an AI cockpit tuned for voice mode, mock interviews, and a premium cyber dashboard.
              </div>
            </div>
            <div className="relative z-10 space-y-3 text-sm text-[rgba(226,232,255,0.76)]">
              <div className="status-chip status-chip-live w-fit">
                <span className="status-dot" />
                Glass, neon, motion
              </div>
              <p>After registration, configure your assistant portrait and drop into the operating system.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
