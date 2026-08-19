import { useContext, useState, useEffect } from "react";
import Pusher from 'pusher-js';
import { AppContext } from "@context/AppContext";
import { useLoggerStore } from "@store/log.jsx";
import { UserRound, Timer } from "lucide-react";
import apiInstance from "@api/apiInstance";
import NotificationDropdown from "../Pusher/NotificationDropdown"; 
import AddClientButton from "@common/AddClientButton";
import CustomLinkButton from "./CustomLinkButton";
import BreakOverlay from "./BreakOverlay";

const Header = () => {
  const { activeUserData, setActiveUserData } = useContext(AppContext);
  const { updateActivityLog, initializeLogData } = useLoggerStore();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [at_status, setAt_status] = useState(null);
  const [notifications, setNotifications] = useState([]); 

  const fetchAttendanceStatus = async (user_id) => {
    try {
      const response = await apiInstance(`/attendance.php?user_id=${user_id}`, 'GET');
      const records = response?.data?.data?.records;
      if (records?.length === 0) {
        setAt_status("none");
      } else if (records[0]?.start_time && records[0]?.end_time) {
        setAt_status("none");
      } else {
        setAt_status(records[0]?.start_time);
      }
    } catch (error) {
      console.error('Error fetching attendance status:', error);
    }
  };

  // Pusher setup for notifications
  useEffect(() => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    if (!user_id) return;

    // Fetch attendance status
    fetchAttendanceStatus(user_id);

    // Initialize Pusher
    const pusher = new Pusher('0608b070c25191598ff3', {
      cluster: 'mt1',
      forceTLS: true
    });

    const channel = pusher.subscribe('notifications-all');

    channel.bind('new-notification', (data) => {
      setNotifications(prev => [...prev, { ...data, read: false }]);
      if (Notification.permission === 'granted') {
        new Notification('Follow-up Reminder', {
          body: `${data.message} (Lead ID: ${data.lead_id})`
        });
      }
    });

    return () => {
      channel.unbind_all();
      channel.unsubscribe();
      pusher.disconnect();
    };
  }, [activeUserData]);

  const formatLocalTime = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    const fdate = `${year}-${month}-${day}`;
    const ftime = `${hours}:${minutes}:${seconds}`;

    return { fdate, ftime };
  };

  const username = activeUserData?.user_name;

  const handleAttendance = async (log) => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const time = new Date();
    const punchinDate = formatLocalTime(time);

    const inRequestBody = {
      user_id,
      punch: log,
      [log === "in" ? "start_time" : "end_time"]: punchinDate["ftime"],
      at_date: punchinDate["fdate"]
    };

    await apiInstance(`/attendance.php`, 'PATCH', inRequestBody);
    fetchAttendanceStatus(user_id);
  };

  useEffect(() => {
    initializeLogData(activeUserData);
  }, [activeUserData, initializeLogData]);

  // Notification handlers
  const clearNotifications = () => {
    setNotifications([]);
  };

  const markAsRead = (index) => {
    setNotifications(prev => {
      const updatedNotifications = [...prev];
      updatedNotifications[index] = { ...updatedNotifications[index], read: true };
      return updatedNotifications;
    });
  };

  return (
    <header className="sticky top-0 left-0 h-12 flex min-w-full items-center justify-between w-full px-8 py-2 bg-white border-b border-gray-200 shadow-sm">
      <div></div>

      <div className="flex justify-end gap-2">
        <NotificationDropdown
          notifications={notifications}
          onClear={clearNotifications}
          onMarkAsRead={markAsRead}
        />

        <CustomLinkButton />

        {activeUserData && activeUserData?.user_position === '3' && (
          <>
            <BreakOverlay />
            <AddClientButton />
          </>
        )}

        {activeUserData && at_status && activeUserData?.user_position === '3' && (
          <button
            className={`group relative flex select-none items-center border border-gray-200 py-1 px-2 shadow-md ${at_status === "none" ? "bg-green-200 border-green-400" : "bg-red-200 border-red-400"}`}
            onClick={() => handleAttendance(at_status === "none" ? "in" : "out")}
          >
            <Timer size={20} />
            <span className="ml-2">
              {at_status === "none" ? (
                <span className="text-green-400 border-green-400"> Punch In</span>
              ) : (
                <>
                  <span className="text-red-600 pr-2">{at_status}</span>
                  <span className="text-red-600 border-red-600"> Punch Out</span>
                </>
              )}
            </span>
          </button>
        )}

        <button className="group  relative flex select-none items-center bg-[#0052CC] border border-gray-200 py-1 px-2 shadow-md">
          <div className="flex items-center">
            <div className="mr-2">
              <UserRound size={20} color="white" />
            </div>
            <div className="text-white text-sm font-medium">
              {username}
            </div>
          </div>
        </button>
      </div>
    </header>
  );
};

export default Header;