import React, { useState, useEffect , useContext } from "react";
import { CalendarClock  } from 'lucide-react';
import apiInstance from "@api/apiInstance";
import { AppContext } from "@context/AppContext";


const BreakOverlay = () => {
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [breakStartTime, setBreakStartTime] = useState(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [breakType, setBreakType] = useState("tea"); 
  const { activeUserData } = useContext(AppContext);

  const formatLocalTime = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  };

  // Check localStorage on component mount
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
      setBreakType(storedBreakType || "tea"); 
    }
  }, []);


  const startBreak = () => {
    const startTime = new Date();
    setIsOnBreak(true);
    setBreakStartTime(startTime);
  
    // Disable all background interactions
    document.body.style.overflow = 'hidden';
  
    // Format the start time in local time
    const localStartTime = formatLocalTime(startTime);
  
    localStorage.setItem('activeBreak', JSON.stringify({
      isOnBreak: true,
      startTime: localStartTime, // Save the local time
      breakType: breakType,
    }));
  };

  const endBreak = async () => {
    const endTime = new Date();
    const duration = Math.floor((endTime - breakStartTime) / 1000);
  
    // Format start and end times in local time
    const localStartTime = formatLocalTime(breakStartTime);
    const localEndTime = formatLocalTime(endTime);
  
    const breakData = {
      user_id: activeUserData?.user_id?.replace("LNUSR", ""),
      start_time: localStartTime, // Use local time
      end_time: localEndTime, // Use local time
      duration: duration,
      break_type: breakType,
    };
  
    try {
      const response = await apiInstance('/break.php', 'PATCH', { breakData });
  
      const result = await response.json();
      if (result.status === 'success') {
        alert('Break data saved successfully');
      } else {
        alert('Failed to save break data');
      }
    } catch (error) {
      console.error('Error:', error);
    }
  
    // Re-enable background interactions
    document.body.style.overflow = 'auto';
  
    localStorage.removeItem('activeBreak');
    setIsOnBreak(false);
    setBreakStartTime(null);
    setTimeElapsed(0);
    setBreakType("tea");
  };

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

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <>
      {!isOnBreak ? (
        <div className="flex items-center gap-2">
        <select
          value={breakType}
          onChange={(e) => setBreakType(e.target.value)}
          className="text-xs border rounded px-2 py-1 outline-[#0052CC]"
        >
          <option value="tea">Tea</option>
          <option value="washroom">Wash Room</option>
          <option value="lunch">Lunch</option>
          <option value="prayer">Prayer</option>
          <option value="meeting">Meeting</option>
        </select>
        <button
          onClick={startBreak}
          className="text-sm bg-[#0052CC] text-white px-3 py-1 flex gap-1 rounded hover:bg-blue-600"
        >
          <CalendarClock size={18} />
          Break
        </button>
      </div>
      ) : (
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
    </>
  );
};

export default BreakOverlay;