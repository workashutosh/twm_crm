import React, { useState, useEffect , useContext } from "react";




import apiInstance from "@api/apiInstance";

import { AppContext } from "@context/AppContext";

const BreakOverlay = () => {

  const [isOnBreak, setIsOnBreak] = useState(false);

  const [breakStartTime, setBreakStartTime] = useState(null);

  const [timeElapsed, setTimeElapsed] = useState(0);

  const [breakType, setBreakType] = useState("tea"); 

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { activeUserData } = useContext(AppContext);

  const breakTypes = [
    { value: "tea", label: "Tea Break", color: "#F59E0B" },
    { value: "washroom", label: "Wash Room", color: "#F59E0B" },
    { value: "lunch", label: "Lunch", color: "#F59E0B" },
    { value: "prayer", label: "Prayer", color: "#F59E0B" },
    { value: "meeting", label: "Meeting", color: "#F59E0B" }
  ];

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

  const startBreak = (selectedBreakType = null) => {

    const startTime = new Date();
    const typeToUse = selectedBreakType || breakType;

    setIsOnBreak(true);
    setBreakStartTime(startTime);
    setBreakType(typeToUse);

    // Disable all background interactions
    document.body.style.overflow = 'hidden';

    // Format the start time in local time
    const localStartTime = formatLocalTime(startTime);

    localStorage.setItem('activeBreak', JSON.stringify({

      isOnBreak: true,

      startTime: localStartTime, // Save the local time

      breakType: typeToUse,

    }));

  };

  const endBreak = async () => {

    // Prevent multiple submissions
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);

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

  

      // apiInstance returns axios response, so use response.data instead of response.json()
      const result = response.data;

      if (result.status !== 'success') {

        alert('Failed to save break data');

      }

    } catch (error) {

      console.error('Error:', error);

      alert('Error saving break data. Please try again.');

    } finally {

      setIsSubmitting(false);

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

        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 text-xs border border-gray-300 rounded px-3 py-1.5 bg-gray-50 hover:bg-gray-100 transition-colors min-w-[140px] justify-between"
          >
            <span className="text-gray-600">Break Type</span>
            <svg 
              className={`w-4 h-4 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isDropdownOpen && (
            <>
              <div 
                className="fixed inset-0 z-80" 
                onClick={() => setIsDropdownOpen(false)}
              />
              <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-70 min-w-[180px]">
                {breakTypes.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => {
                      startBreak(type.value);
                      setIsDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 transition-colors first:rounded-t last:rounded-b"
                  >
                    <div 
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: type.color }}
                    />
                    <span>{type.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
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

              disabled={isSubmitting}

              className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"

            >

              {isSubmitting ? 'Saving...' : 'End Break'}

            </button>

          </div>

        </div>

      )}

    </>

  );

};

export default BreakOverlay;