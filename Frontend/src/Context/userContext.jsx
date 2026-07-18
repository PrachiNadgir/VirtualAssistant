import { createContext, useCallback, useEffect, useState } from "react";
import axios from "axios";

export const userDataContext = createContext();

const UserContext = ({ children }) => {
  const serverURL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:3000`;

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

 
  const [FrontendImage, setFrontendImage] = useState(null);
  const [BackendImage, setBackendImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  
  const handleCurrentUser = useCallback(async () => {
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
  }, [serverURL]);

  useEffect(() => {
    handleCurrentUser();
  }, [handleCurrentUser]);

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


