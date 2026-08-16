import { useContext, useState, useEffect } from "react";
import Pusher from 'pusher-js';
import { AppContext } from "@context/AppContext";
import { useLoggerStore } from "@store/log.jsx";
import { UserRound, Timer, ChevronDown } from "lucide-react";
import apiInstance from "@api/apiInstance";
import NotificationDropdown from "../Pusher/NotificationDropdown"; 
import AddClientButton from "@common/AddClientButton";
import CustomLinkButton from "./CustomLinkButton";

const Header = () => {
  const { activeUserData, setActiveUserData } = useContext(AppContext);
  const { updateActivityLog, initializeLogData } = useLoggerStore();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [at_status, setAt_status] = useState(null);
  const [notifications, setNotifications] = useState([]); 

  // --- Break system states ---
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [breakStartTime, setBreakStartTime] = useState(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [breakType, setBreakType] = useState(null);
  const [currentStatus, setCurrentStatus] = useState({ type: 'online', label: 'Online' });
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);

  // --- Break system effects ---
  useEffect(() => {
    const activeBreak = localStorage.getItem('activeBreak');
    if (activeBreak) {
      const { isOnBreak: storedIsOnBreak, startTime, breakType: storedBreakType } = JSON.parse(activeBreak);
      const startTimeDate = new Date(startTime);
      const now = new Date();
      const elapsed = Math.floor((now - startTimeDate) / 1000);
      setIsOnBreak(storedIsOnBreak);
      setBreakStartTime(startTimeDate);
      setTimeElapsed(elapsed);
      setBreakType(storedBreakType);
      setCurrentStatus({ type: 'break', label: storedBreakType });
    }
  }, []);

  useEffect(() => {
    let interval;
    if (isOnBreak) {
      interval = setInterval(() => {
        const now = new Date().getTime();
        const elapsed = Math.floor((now - breakStartTime) / 1000);
        setTimeElapsed(elapsed);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOnBreak, breakStartTime]);

  // --- Break system handlers ---
  const formatLocalTime = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStatusChange = async (newStatus) => {
    setStatusDropdownOpen(false);
    if (isOnBreak && newStatus.type !== 'break') {
      await endBreak();
    }
    if (newStatus.type === 'break' && !isOnBreak) {
      const startTime = new Date();
      setIsOnBreak(true);
      setBreakStartTime(startTime);
      setBreakType(newStatus.label.toLowerCase());
      const localStartTime = formatLocalTime(startTime);
      localStorage.setItem('activeBreak', JSON.stringify({
        isOnBreak: true,
        startTime: localStartTime,
        breakType: newStatus.label.toLowerCase(),
      }));
    }
    setCurrentStatus(newStatus);
  };

  const endBreak = async () => {
    if (!isOnBreak) return;
    const endTime = new Date();
    const duration = Math.floor((endTime - breakStartTime) / 1000);
    const localStartTime = formatLocalTime(breakStartTime);
    const localEndTime = formatLocalTime(endTime);
    const breakData = {
      user_id: activeUserData?.user_id?.replace("LNUSR", ""),
      start_time: localStartTime,
      end_time: localEndTime,
      duration: duration,
      break_type: breakType,
    };
    try {
      const response = await apiInstance('/break.php', 'PATCH', { breakData });
      if (response.data.status === 'success') {
        console.log('Break ended successfully');
      }
    } catch (error) {
      console.error('Error:', error);
    }
    localStorage.removeItem('activeBreak');
    setIsOnBreak(false);
    setBreakStartTime(null);
    setTimeElapsed(0);
    setBreakType(null);
    setCurrentStatus({ type: 'online', label: 'Online' });
  };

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

  const username = activeUserData?.user_name;

  const handleAttendance = async (log) => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const time = new Date();
    const localTime = formatLocalTime(time); // "2025-07-10T09:22:16"
    const [at_date, startOrEndTime] = localTime.split('T');

    const inRequestBody = {
      user_id,
      punch: log,
      at_date,
      [log === "in" ? "start_time" : "end_time"]: startOrEndTime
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
      <div className="flex justify-end gap-2 items-center">
        {/* Break Status Dropdown */}
        <div className="relative mr-4">
          <button 
            className="border border-gray-200 rounded-md p-2 flex items-center justify-between min-w-[120px] bg-white"
            onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
          >
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${
                currentStatus.type === 'online' ? 'bg-green-500' :
                currentStatus.type === 'offline' ? 'bg-red-500' :
                'bg-yellow-500'
              }`}></div>
              <span className="capitalize">{currentStatus.label}</span>
              {isOnBreak && <span className="text-xs text-gray-500">({formatTime(timeElapsed)})</span>}
            </div>
            <ChevronDown size={16} />
          </button>
          {statusDropdownOpen && (
            <div className="absolute top-full left-0 right-0 border border-gray-200 bg-white z-10 mt-1 rounded-md shadow-md">
              <ul>
                <li 
                  className="p-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleStatusChange({ type: 'online', label: 'Online' })}
                >
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span>Online</span>
                </li>
                <li 
                  className="p-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleStatusChange({ type: 'offline', label: 'Offline' })}
                >
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <span>Offline</span>
                </li>
                <li className="border-t border-gray-200 my-1"></li>
                <li 
                  className="p-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleStatusChange({ type: 'break', label: 'Tea' })}
                >
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span>Tea Break</span>
                </li>
                <li 
                  className="p-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleStatusChange({ type: 'break', label: 'Washroom' })}
                >
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span>Washroom Break</span>
                </li>
                <li 
                  className="p-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleStatusChange({ type: 'break', label: 'Lunch' })}
                >
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span>Lunch Break</span>
                </li>
                <li 
                  className="p-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleStatusChange({ type: 'break', label: 'Prayer' })}
                >
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span>Prayer Break</span>
                </li>
              </ul>
            </div>
          )}
        </div>
        <NotificationDropdown
          notifications={notifications}
          onClear={clearNotifications}
          onMarkAsRead={markAsRead}
        />
        <CustomLinkButton />
        {activeUserData && String(activeUserData?.user_position) === '3' && <AddClientButton />}
        {activeUserData && at_status && String(activeUserData?.user_position) === '3' && (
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
      {/* Break Overlay */}
      {isOnBreak && (
        <div 
          className="fixed inset-0" 
          style={{
            zIndex: 99999,
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div className="bg-white p-8 rounded-lg shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">You are on a {breakType} break</h2>
            <div className="text-4xl font-mono mb-6">
              {formatTime(timeElapsed)}
            </div>
            <button
              onClick={endBreak}
              className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600 transition-colors"
            >
              End Break
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;