import React, { useState, useEffect, useContext } from 'react';
import Pusher from 'pusher-js';
import { AppContext } from "@context/AppContext";
import NotificationDropdown from "./NotificationDropdown";

function PusherNotify({ notifications, setNotifications }) {
  const [pendingFollowups, setPendingFollowups] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('Initializing');
  const [error, setError] = useState(null);
  const [debugLogs, setDebugLogs] = useState([]);
  const { activeUserData } = useContext(AppContext);

  const user_id = activeUserData?.user_id?.replace('LNUSR', '');

  const addLog = (message) => {
    setDebugLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), message }]);
  };

  useEffect(() => {
    addLog('Setting up Pusher connection...');
    Pusher.logToConsole = true;

    const pusher = new Pusher('0608b070c25191598ff3', {
      cluster: 'mt1',
      forceTLS: true
    });

    pusher.connection.bind('connecting', () => {
      addLog('Connecting to Pusher...');
      setConnectionStatus('Connecting');
    });

    pusher.connection.bind('connected', () => {
      addLog('Connected to Pusher!');
      setConnectionStatus('Connected');
    });

    pusher.connection.bind('failed', () => {
      addLog('Connection to Pusher failed!');
      setConnectionStatus('Failed');
    });

    pusher.connection.bind('error', (err) => {
      addLog(`Pusher connection error: ${JSON.stringify(err)}`);
    });

    const channel = pusher.subscribe('notifications-all');

    channel.bind_global((eventName, data) => {
      addLog(`Received event: ${eventName} with data: ${JSON.stringify(data)}`);
    });

    channel.bind('pusher:subscription_succeeded', () => {
      addLog('Successfully subscribed to notifications-all channel');
    });

    channel.bind('new-notification', (data) => {
      addLog(`Received new-notification event: ${JSON.stringify(data)}`);
      setNotifications(prev => [...prev, { ...data, read: false }]);
      if (Notification.permission === 'granted') {
        new Notification('Follow-up Reminder', {
          body: `${data.message} (Lead ID: ${data.lead_id})`
        });
      }
    });

    channel.bind('all-pending-followups', (data) => {
      addLog(`Received all-pending-followups event with ${data.count} followups`);
      setPendingFollowups(data.followups);
    });

    return () => {
      addLog('Cleaning up Pusher connection');
      channel.unbind_all();
      channel.unsubscribe();
      pusher.disconnect();
    };
  }, []);

  const requestNotificationPermission = () => {
    Notification.requestPermission().then(permission => {
      addLog(`Notification permission: ${permission}`);
    });
  };

  const testLocalNotification = () => {
    const mockData = {
      message: 'This is a local test notification',
      timestamp: new Date().toISOString(),
      id: Math.floor(Math.random() * 9000) + 1000,
      lead_id: Math.floor(Math.random() * 1000),
      added_by: '15'
    };
    addLog('Creating test notification locally');
    setNotifications(prev => [...prev, { ...mockData, read: false }]);
  };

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
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Notifications</h1>
      <div className="mb-4">
        <p className="text-gray-700">Connection status: <strong>{connectionStatus}</strong></p>
        {error && <p className="text-red-500">Error: {error}</p>}
      </div>

      <div className="flex space-x-4 mb-6">
        <button
          onClick={requestNotificationPermission}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Enable Browser Notifications
        </button>
        <button
          onClick={testLocalNotification}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Test Local Notification
        </button>
      </div>

      <NotificationDropdown
        notifications={notifications}
        onClear={clearNotifications}
        onMarkAsRead={markAsRead}
      />

      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-2">All Pending Follow-ups ({pendingFollowups.length})</h2>
        {pendingFollowups.length === 0 ? (
          <p className="text-gray-500">No pending follow-ups</p>
        ) : (
          <div>
            {pendingFollowups.map((followup, index) => (
              <div key={index} className="p-4 border-b border-gray-200">
                <p className="font-bold">Lead ID: {followup.lead_id}</p>
                <p>Follow-up Date: {followup.next_followup_date}</p>
                <p>Remark: {followup.remark}</p>
                <p>Agent ID: {followup.added_by}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6">
        <h3 className="text-lg font-semibold mb-2">Debug Logs</h3>
        <button
          onClick={() => setDebugLogs([])}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 mb-2"
        >
          Clear Logs
        </button>
        <div className="max-h-52 overflow-y-auto border border-gray-300 p-4 rounded">
          {debugLogs.map((log, index) => (
            <div key={index} className="text-sm text-gray-600">
              <span className="text-gray-400">[{log.time}]</span> {log.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default PusherNotify;