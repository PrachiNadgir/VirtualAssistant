import React, { useState, useContext } from "react";
import bg from "../assets/authbg.jpg";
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
    <div
      className="w-full h-screen bg-cover flex justify-center items-center"
      style={{ backgroundImage: `url(${bg})` }}
    >
      <form
        className="w-[90%] h-[600px] max-w-[500px] bg-[#05020709] backdrop-blur shadow-lg shadow-blue-600 flex flex-col justify-center items-center gap-[20px] px-[20px]"
        onSubmit={handleSignup}
      >
        <h1 className="text-white text-[30px] font-semibold font-serif mb-[30px]">
          Register to <span className="text-blue-600">Virtual Assistant</span>
        </h1>

        <input
          type="text"
          placeholder="Enter your name"
          className="w-full h-[60px] outline-0 border-2 border-white bg-transparent text-white px-[20px] rounded-full"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <input
          type="email"
          placeholder="Email"
          className="w-full h-[60px] outline-0 border-2 border-white bg-transparent text-white px-[20px] rounded-full"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="w-full h-[60px] relative">
          <input
            type={showpassword ? "text" : "password"}
            placeholder="Password"
            className="w-full h-full outline-0 border-2 border-white bg-transparent text-white px-[20px] rounded-full"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {!showpassword ? (
            <IoEye
              className="absolute top-[18px] right-[40px] text-white w-[25px] h-[25px] cursor-pointer"
              onClick={() => setshowpassword(true)}
            />
          ) : (
            <IoEyeOff
              className="absolute top-[18px] right-[40px] text-white w-[25px] h-[25px] cursor-pointer"
              onClick={() => setshowpassword(false)}
            />
          )}
        </div>

        {err && <p className="text-red-600 text-[16px]">*{err}</p>}

        <button
          className="min-w-[130px] h-[50px] bg-white rounded-full text-[18px] font-bold"
          disabled={loading}
        >
          {loading ? "Loading..." : "Sign Up"}
        </button>

        <p className="text-white cursor-pointer" onClick={() => navigate("/signin")}>
          Already have an account?{" "}
          <span className="text-blue-600 font-semibold">Sign In</span>
        </p>
      </form>
    </div>
  );
};

export default Signup;
