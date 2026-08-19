import React, { useEffect, useState, useContext } from "react";
import IMAGES from "../images";
import { toast } from "react-toastify";
import { getUserPlatform } from "../utils/getUserPlatform";
import { useNavigate } from "react-router-dom";
import { setLocalStorage } from "../utils/setLocalStorage";
import { normalizeUserRole } from "../utils/normalizeUserRole";
import { AppContext } from "../context/AppContext";
import { getLocalStorage } from "../utils/getLocalStorage";
import axiosInstance from "../api/axiosInstance";
import apiInstance from "../api/apiInstance";
import { useLoggerStore } from "@store/log.jsx";
import LoaderComponent from "../components/common/LoaderComponent";
import logo1 from "../../public/tnslogo.png";

const LoginPage = () => {
  const { setActiveUserData, activeUserData } = useContext(AppContext);
  const [whatsAppNumber, setWhatsAppNumber] = useState("");
  const [password, setPassword] = useState("");
  const [userPlatform, setUserPlatform] = useState(null);
  const [loaderActive, setLoaderActive] = useState(false);
  const navigate = useNavigate();

  const { updateActivityLog, initializeLogData } = useLoggerStore();

  const handleLogCheck = async (log) => {
    updateActivityLog(log);
  }

  useEffect(() => {
    initializeLogData(activeUserData);
  }, [activeUserData, initializeLogData]);

  useEffect(() => {
    setUserPlatform(getUserPlatform());

    try {
      if (getLocalStorage()) {
        window.location.href = "/";
      }
    } catch (error) {}
  }, []);

  const handleInputChange = (e) => {
    setWhatsAppNumber(e.target.value);
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
  };

  const handleLogin = async () => {
    setLoaderActive(true);
    const regex = /^[6-9]\d{9}$/;

    // if (!regex.test(whatsAppNumber)) {
    //   toast.error("Invalid Number");
    //   setLoaderActive(false);
    //   return;
    // }

    if (!password) {
      toast.error("Please enter password");
      setLoaderActive(false);
      return;
    }

    try {
      const res = await axiosInstance("/session", "POST", {
        number: whatsAppNumber,
        password: password,
        platform: userPlatform
      });

      //handleLogCheck(`Login Success for ${whatsAppNumber}`);
      
      // Store tokens first so apiInstance can use them
      setLocalStorage(
        res?.data?.data?.access_token,
        res?.data?.data?.access_token_expiry,
        res?.data?.data?.refresh_token,
        res?.data?.data?.refresh_token_expiry,
        res?.data?.data?.session_id
      );

      // Get team type after tokens are stored
      let teamType = null;
      try {
        const teamRes = await apiInstance("/get_team_type.php", "POST", {
          user_id: res?.data?.data?.user_id.replace('LNUSR', '')
        });
        teamType = teamRes?.data?.data?.team_type;
        console.log(teamType);
        // Update localStorage with team type
        setLocalStorage(
          res?.data?.data?.access_token,
          res?.data?.data?.access_token_expiry,
          res?.data?.data?.refresh_token,
          res?.data?.data?.refresh_token_expiry,
          res?.data?.data?.session_id,
          teamType
        );
      } catch (teamError) {
        console.warn("Failed to get team type:", teamError);
      }

      setActiveUserData({
        user_name: res?.data?.data?.user_name,
        user_id: res?.data?.data?.user_id,
        user_position: normalizeUserRole(res?.data?.data?.user_role) ?? res?.data?.data?.user_role,
        team_type: teamType,
      });
      navigate("/");
    } catch (error) {
      toast.error(error?.response?.data?.messages[0] || "Login failed");
      handleLogCheck(`Login Failed for ${whatsAppNumber}`);
    } finally {
      setLoaderActive(false);
    }
  };



  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

  return (
    <section className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-10">
      {loaderActive && <LoaderComponent />}
      <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-white shadow-2xl flex">
        {/* Left side with image background */}
        <div className="hidden md:block w-1/2 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1497215842964-222b430dc094?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1170&q=80')" }}>
          <div className="h-full w-full bg-blue-900 bg-opacity-50 flex items-center justify-center p-12">
            <div className="text-white text-center">
              <div className="flex justify-center items-center mb-6">
              <img src={logo1} className="w-[120px] max-w-full" alt="TNS Logo" />
            </div>
              <h2 className="text-3xl font-bold mb-6">Welcome to TNS CRM</h2>
            </div>
          </div>
        </div>
        
        {/* Right side with login form */}
        <div className="w-full md:w-1/2 p-8 md:p-12">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-1">Sign In</h2>
            <p className="text-sm text-gray-500">Access your dashboard</p>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
              <input
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                type="text"
                placeholder="Enter your username"
                value={whatsAppNumber}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <input
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={handlePasswordChange}
                onKeyPress={handleKeyPress}
              />
            </div>
            
            <div className="pt-4">
              <button
                onClick={handleLogin}
                className="w-full py-3 px-4 border border-transparent rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
              >
                Sign In
              </button>
            </div>
          </div>
          
          <div className="mt-8 text-center text-xs text-gray-500">
            <p>© {new Date().getFullYear()} TNS CRM. All rights reserved.</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
