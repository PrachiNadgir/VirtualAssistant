import { createContext, useEffect, useState } from "react";
import axios from "axios";

export const userDataContext = createContext();

const UserContext = ({ children }) => {
  const serverURL =
    import.meta.env.VITE_API_URL || "http://localhost:3000";

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

 
  const [FrontendImage, setFrontendImage] = useState(null);
  const [BackendImage, setBackendImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [assistantListeningEnabled, setAssistantListeningEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState(() => {
    try {
      return localStorage.getItem('jarvis_selected_voice') || null;
    } catch (e) {
      return null;
    }
  });

  
  const handleCurrentUser = async () => {
    try {
      const res = await axios.get(`${serverURL}/api/user/current`, {
        withCredentials: true,
      });
      setUserData(res.data);
    } catch {
      setUserData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleCurrentUser();
  }, []);

  useEffect(() => {
    try {
      if (selectedVoice) localStorage.setItem('jarvis_selected_voice', selectedVoice);
    } catch (e) {}
  }, [selectedVoice]);

  return (
    <userDataContext.Provider
      value={{
      
        userData,
        setUserData,
        loading,
        serverURL,

      
        FrontendImage,
        setFrontendImage,
        BackendImage,
        setBackendImage,
        selectedImage,
        setSelectedImage,
        selectedVoice,
        setSelectedVoice,
        assistantListeningEnabled,
        setAssistantListeningEnabled,
      }}
    >
      {children}
    </userDataContext.Provider>
  );
};

export default UserContext;
