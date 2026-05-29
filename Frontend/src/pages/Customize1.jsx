import React, { useContext, useState } from "react";
import { userDataContext } from "../Context/userContext";
import { IoArrowBackOutline } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Customize1 = () => {
  const {
    userData,
    BackendImage,
    selectedImage,
    serverURL,
    setUserData
  } = useContext(userDataContext);

  const [assistantName, setAssistantName] = useState(
    userData?.assistantName || ""
  );
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const navigate = useNavigate();

  const handleUpdateAssistant = async () => {
    if (loading) return;
    setErr("");

    if (!assistantName.trim()) {
      setErr("Assistant name is required");
      return;
    }

    if (!BackendImage && (!selectedImage || selectedImage === "input")) {
      setErr("Please choose an assistant image before continuing");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("assistantName", assistantName.trim());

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
      setErr(error.response?.data?.message || "Could not update assistant");
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-[100vh] bg-gradient-to-t from-[black] to-[#531ca4] flex justify-center items-center flex-col p-[20px]">
      <IoArrowBackOutline
        className="absolute top-[30px] left-[30px] text-white w-[25px] h-[25px] cursor-pointer"
        onClick={() => navigate("/customize")}
      />

      <h1 className="text-white text-center font-semibold mb-[30px]">
        Enter your{" "}
        <span className="text-blue-400 font-bold">Assistant Name</span>
      </h1>

      <input
        type="text"
        placeholder="Enter your Assistant name"
        className="w-full max-w-[600px] h-[60px] outline-0 border-2 border-white bg-transparent text-white placeholder-gray-400 px-[20px] py-[10px] rounded-full text-[15px]"
        value={assistantName}
        onChange={(e) => setAssistantName(e.target.value)}
        required
      />

      {err && <p className="text-red-400 mt-[10px]">{err}</p>}

      {assistantName && (
        <button
          className="min-w-[200px] h-[50px] bg-white rounded-full mt-[20px] text-[18px] font-bold cursor-pointer disabled:opacity-60"
          disabled={loading}
          onClick={handleUpdateAssistant}
        >
          {loading ? "Loading..." : "Finally Create Your Assistant"}
        </button>
      )}
    </div>
  );
};

export default Customize1;
