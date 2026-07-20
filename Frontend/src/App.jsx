import React, { useContext } from "react";
import { userDataContext } from "./Context/userContext";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Signin from "./pages/Signin";
import Signup from "./pages/Signup";
import HomePage from "./pages/HomePage";
import Customize from "./pages/Customize";
import Customize1 from "./pages/Customize1";
import InterviewSimulator from "./pages/InterviewSimulator";

function App() {
  const { userData, loading } = useContext(userDataContext);

  if (loading) {
    return <div style={{ color: "white" }}>Loading...</div>;
  }

  const router = createBrowserRouter([
    {
      path: "/",
      element: !userData
        ? <Signin />
        : userData.assistantName && userData.assistantImage
        ? <HomePage />
        : <Customize />,
    },
    {
      path: "/signin",
      element: userData ? <HomePage /> : <Signin />,
    },
    {
      path: "/signup",
      element: userData ? <HomePage /> : <Signup />,
    },
    {
      path: "/customize",
      element: userData ? <Customize /> : <Signin />,
    },
    {
      path: "/customize1",
      element: userData ? <Customize1 /> : <Signin />,
    },
    {
      path: "/interview",
      element: userData ? <InterviewSimulator /> : <Signin />,
    },
  ]);

  return <RouterProvider router={router} />;
}

export default App;
