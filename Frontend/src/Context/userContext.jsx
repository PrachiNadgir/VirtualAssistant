import { createContext, useEffect, useState } from "react";
import axios from "axios";

export const userDataContext = createContext();

const UserContext = ({ children }) => {
  const serverURL = "https://virtualassistant-backend-jlu6.onrender.com";

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

 
  const [FrontendImage, setFrontendImage] = useState(null);
  const [BackendImage, setBackendImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  
  const handleCurrentUser = async () => {
    try {
      const res = await axios.get(`${serverURL}/api/user/current`, {
        withCredentials: true,
      });
      setUserData(res.data);
    } catch (error) {
      setUserData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleCurrentUser();
  }, []);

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
      }}
    >
      {children}
    </userDataContext.Provider>
  );
};

export default UserContext;
