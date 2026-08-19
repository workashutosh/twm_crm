import React, { useState, useEffect, useContext } from 'react';
import PropTypes from 'prop-types';
import { AppContext } from '@context/AppContext'; 
import Rsidebar from "@components/common/Rsidebar";

const NotificationDropdown = ({ notifications = [], onClear, onMarkAsRead }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { activeUserData } = useContext(AppContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const openSidebar = () => setSidebarOpen(true);
  const closeSidebar = () => setSidebarOpen(false);

  const user_position = activeUserData?.user_position || null;
  const position = user_position !== "3" ? "admin" : "sales_person";

  const user_id = Number(activeUserData?.user_id?.replace('LNUSR', '')) || null;

  const filteredNotifications = Array.isArray(notifications)
  ? position === "admin" 
    ? notifications 
    : notifications.filter(n => String(n.added_by) === String(user_id))
  : [];


  useEffect(() => {
    const unread = filteredNotifications.filter(n => !n.read).length;
    setUnreadCount(unread);
  }, [notifications, user_id]);

  const handleNotificationClick = (filteredIndex) => {
    setSidebarOpen(true);
    if (filteredNotifications[filteredIndex] && !filteredNotifications[filteredIndex].read) {
      const originalIndex = notifications.indexOf(filteredNotifications[filteredIndex]);
      if (originalIndex !== -1) {
        onMarkAsRead(originalIndex);
      }
    }
  };

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative text-lg p-2 text-gray-700 hover:text-gray-900 focus:outline-none transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      <Rsidebar 
        isOpen={sidebarOpen} 
        onClose={closeSidebar} 
        title="Follow Up"
        lead_id={filteredNotifications[0]?.lead_id}
        user_id={filteredNotifications[0]?.added_by}
      />

      {isOpen && (
        <div className="absolute right-0 mt-1 w-72 bg-white rounded shadow-lg z-10 border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-100">
            <h4 className="text-sm font-semibold text-gray-700">
              Notifications ({filteredNotifications.length})
            </h4>
            {filteredNotifications.length > 0 && (
              <button
                onClick={onClear}
                className="text-xs text-red-500 hover:text-red-700 font-medium"
              >
                Clear All
              </button>
            )}
          </div>
          
          {filteredNotifications.length === 0 ? (
            <div className="py-6 px-3 text-center">
              <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
              </svg>
              <p className="text-sm text-gray-500">No notifications</p>
            </div>
          ) : (
            <ul className="max-h-56 overflow-y-auto">
              {filteredNotifications.map((notification, index) => (
                <li
                  key={index}
                  onClick={() => handleNotificationClick(notification)}
                  className={`px-3 py-2 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors ${
                    notification.read ? 'bg-gray-50' : ''
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <p className="text-sm font-medium text-gray-800">{notification?.message || 'No message'}</p>
                    <div className={`h-2 w-2 rounded-full mt-1 ${notification.read ? 'bg-gray-300' : 'bg-blue-500'}`}></div>
                  </div>
                  <div className="mt-1 flex flex-wrap text-xs text-gray-500">
                    <span className="mr-2">ID: {notification?.lead_id || 'N/A'}</span>
                    <span>{notification?.timestamp || 'N/A'}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

NotificationDropdown.propTypes = {
  notifications: PropTypes.array,
  onClear: PropTypes.func.isRequired,
  onMarkAsRead: PropTypes.func.isRequired,
};

export default NotificationDropdown;