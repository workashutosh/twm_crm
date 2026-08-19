import React, { useEffect, useState, useMemo, useContext } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Clock, Users, AlertTriangle, DollarSign, Target, Calendar, Timer, BarChart2, Table, Phone, Bell, BookCheck, X } from "lucide-react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { AppContext } from "@context/AppContext";
import apiInstance from "@api/apiInstance";
import SuccessMessage from "./SuccessMessage";
import { useDialer } from "@context/DialerContext";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const SalesDashboard = () => {
  const { activeUserData } = useContext(AppContext);
  const user_id = activeUserData?.user_id?.replace('LNUSR', '');
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('pipeline');
  const [todayLeadTab, setTodayLeadTab] = useState('callbacks');
  const [loading, setLoading] = useState(true);
  const [isTableView, setIsTableView] = useState(false);
  const [todayFollowupCounts, setTodayFollowupCounts] = useState({
    callbacks: 0,
    followups: 0,
  });
  const [todayCallbacks, setTodayCallbacks] = useState([]);
  const [todayFollowups, setTodayFollowups] = useState([]);
  const [dropdownData, setDropdownData] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState('');
  const { makeCall: dialerMakeCall, setShowDialer, setNumberToCall } = useDialer();

  function formatTime(seconds) {
    if (seconds < 60) {
        return `${seconds} second${seconds !== 1 ? 's' : ''}`;
    }
    
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (remainingSeconds === 0) {
        return `${minutes} min${minutes !== 1 ? 's' : ''}`;
    }
    
    return `${minutes} min ${remainingSeconds} second${remainingSeconds !== 1 ? 's' : ''}`;
}

  const getTodayDateStr = (value) => {
    const date = value ? new Date(String(value).replace(' ', 'T')) : new Date();
    if (Number.isNaN(date.getTime())) {
      return String(value || '').split('T')[0].split(' ')[0];
    }
    return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  };

  const isTodayRow = (item) => {
    const todayStr = getTodayDateStr();
    const scheduled = getTodayDateStr(item?.next_followup_date || item?.next_day_date);
    const tagged = getTodayDateStr(item?.tag_date || item?.latest_followup_date || item?.assigned_at);
    return scheduled === todayStr || tagged === todayStr;
  };

  const isFreeTrialRow = (item) => {
    const type = String(
      item?.followup_type ||
      item?.status_name ||
      item?.latest_followup_status ||
      ''
    ).toLowerCase();
    return type.includes('free') || type.includes('trail') || type.includes('trial');
  };

  const getLeadId = (item) => item?.lead_id || item?.ID;

  const getData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, callbackRes, followupRes, dropdownRes] = await Promise.all([
        apiInstance(`/agenDashboard.php?user_id=${user_id}`, 'GET'),
        apiInstance(`/agentFollowups.php?user_id=${user_id}&type=callbacks`, 'GET'),
        apiInstance(`/agentFollowups.php?user_id=${user_id}&type=followups`, 'GET'),
        apiInstance('/dropdowndata.php', 'POST'),
      ]);
      setData(dashboardRes?.data?.data);
      setDropdownData(dropdownRes?.data);

      const callbacks = (callbackRes?.data?.data || []).filter((item) => isTodayRow(item) && !isFreeTrialRow(item));
      const followups = (followupRes?.data?.data || []).filter((item) => isTodayRow(item) && !isFreeTrialRow(item));
      setTodayCallbacks(callbacks);
      setTodayFollowups(followups);
      setTodayFollowupCounts({
        callbacks: callbacks.length,
        followups: followups.length,
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user_id) {
      getData();
    }
  }, [user_id]);

  const TARGET_AMOUNT = 180000;
  const currentMonthName = new Date().toLocaleString('en-IN', {
    month: 'long',
    timeZone: 'Asia/Kolkata',
  });

  const performanceData = useMemo(() => {
    return data?.user_performance_metrics?.map(item => ({
      name: item.name,
      count: parseInt(item.status_count)
    })) || [];
  }, [data]);

  const TabButton = ({ name, label, active }) => (
    <button
      className={`px-2 py-2 text-sm font-medium rounded-t-lg ${
        active ? 'bg-white border-t border-x text-blue-600' : 'bg-gray-50 text-gray-600'
      }`}
      onClick={() => setActiveTab(name)}
    >
      {label}
    </button>
  );

  const LeaderboardRow = ({ name, amount }) => {
    const percentage = (amount / Math.max(...data?.sales_leaderboard?.map(item => parseInt(item.amount)) || [1])) * 100;
    const bgColor = amount == 0 ? 'bg-red-100' : `bg-green-${Math.min(Math.floor(percentage / 10) * 100, 500)}`;
    
    return (
      <div className="flex items-center gap-2 text-xs p-1 border-b">
        <div className="flex-1">{name}</div>
        <div className={`px-2 py-1 rounded ${bgColor}`}>
          ₹{parseInt(amount).toLocaleString()}
        </div>
      </div>
    );
  };

  const StatCard = ({ icon: Icon, label, value, subValue, onClick }) => (
    <div
      className={`bg-white p-4 rounded-lg border ${onClick ? 'cursor-pointer hover:border-blue-400' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center gap-2 text-gray-600 mb-1">
        <Icon size={18} />
        <span className="text-sm">{label}</span>
      </div>
      <div className="text-xl font-bold">{value}</div>
      {subValue && <div className="text-sm text-gray-500 mt-1">{subValue}</div>}
    </div>
  );

  const openTagPanel = (lead) => {
    setSelectedLead({
      ...lead,
      lead_id: getLeadId(lead),
      remark: lead.remark || lead.latest_followup_remark,
    });
    setUpdateStatusType(null);
    setUpdateNextFollowupDate(null);
    setUpdateRemark('');
  };

  const closeTagPanel = () => {
    setSelectedLead(null);
    setUpdateStatusType(null);
    setUpdateNextFollowupDate(null);
    setUpdateRemark('');
  };

  const handleCallLead = (e, phone) => {
    e.stopPropagation();
    const cleanNumber = String(phone || '').replace(/\D/g, '');
    const formattedNumber = cleanNumber.startsWith('91') ? cleanNumber : `91${cleanNumber}`;
    setNumberToCall(formattedNumber);
    setShowDialer(true);
    dialerMakeCall(formattedNumber);
  };

  const handleWhatsApp = (e, phone) => {
    e.stopPropagation();
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const phoneNumber = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    window.open(`https://wa.me/${phoneNumber}`, '_blank');
  };

  const handleUpdateLead = async () => {
    if (!updateStatusType) {
      alert('Please select a Disposition status');
      return;
    }
    const statusId = Number(updateStatusType);
    if ((statusId === 16 || statusId === 24) && !updateNextFollowupDate) {
      alert('Please select a next follow-up date');
      return;
    }
    const originalDate = updateNextFollowupDate ? new Date(updateNextFollowupDate) : null;
    let formattedDateString = null;
    if (originalDate) {
      const year = originalDate.getFullYear();
      const month = String(originalDate.getMonth() + 1).padStart(2, '0');
      const day = String(originalDate.getDate()).padStart(2, '0');
      const hours = String(originalDate.getHours()).padStart(2, '0');
      const minutes = String(originalDate.getMinutes()).padStart(2, '0');
      const seconds = String(originalDate.getSeconds()).padStart(2, '0');
      formattedDateString = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }
    try {
      const response = await apiInstance('/followupRemark.php', 'POST', {
        status: statusId,
        next_followup_date: (statusId === 16 || statusId === 24) ? formattedDateString : null,
        remark: updateRemark,
        user_id,
        lead_id: getLeadId(selectedLead),
      });
      if (response.status === 200) {
        const leadId = getLeadId(selectedLead);
        setTodayCallbacks((prev) => {
          const next = prev.filter((item) => getLeadId(item) !== leadId);
          setTodayFollowupCounts((counts) => ({ ...counts, callbacks: next.length }));
          return next;
        });
        setTodayFollowups((prev) => {
          const next = prev.filter((item) => getLeadId(item) !== leadId);
          setTodayFollowupCounts((counts) => ({ ...counts, followups: next.length }));
          return next;
        });
        closeTagPanel();
        alert('Lead Updated Successfully');
      }
    } catch (error) {
      console.error(error);
      alert('Error updating lead');
    }
  };

  const TodayLeadTable = ({ leads, emptyText }) => (
    <>
      {leads.length === 0 ? (
        <p className="p-4 text-sm text-gray-500">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-sm">
            <thead className="bg-white sticky top-0">
              <tr className="text-left text-xs text-gray-500 uppercase">
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Phone</th>
                <th className="px-3 py-2">Next Followup</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead, index) => (
                <tr key={`${getLeadId(lead)}-${index}`} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2 truncate max-w-[140px]">{lead.name || 'N/A'}</td>
                  <td className="px-3 py-2">{lead.phone || 'N/A'}</td>
                  <td className="px-3 py-2 text-xs">
                    {lead.next_followup_date || lead.next_day_date || lead.tag_date || 'Not set'}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={(e) => handleCallLead(e, lead.phone)}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                        title="Call"
                      >
                        <Phone size={14} />
                      </button>
                      <button
                        onClick={(e) => handleWhatsApp(e, lead.phone)}
                        className="p-1.5 text-green-700 hover:bg-green-50 rounded"
                        title="WhatsApp"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                        </svg>
                      </button>
                      <button
                        onClick={() => openTagPanel(lead)}
                        className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        Tag
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  if (loading) return <LoaderComponent />;

  return (
    <section className="flex-1 my-4 ml-4 mr-7">

    {/* <SuccessMessage /> */}

      <div className="w-full bg-white shadow-sm rounded-lg">
        <div className="p-3">
          <div className="flex gap-2">
            <TabButton name="pipeline" label="Sales Pipeline" active={activeTab === 'pipeline'} />
            <TabButton name="break" label="Break" active={activeTab === 'break'} />
            <TabButton name="attendance" label="Attendance" active={activeTab === 'attendance'} />
          </div>
        </div>

        <div className="p-4">
          {activeTab === 'pipeline' && (
            <div className="space-y-6">
              {/* Transaction Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <StatCard
                  icon={Target}
                  label={`${currentMonthName} Target Progress`}
                  value={`₹${parseInt(data?.user_transaction_stats?.amount_this_month || 0).toLocaleString()}`}
                  subValue={`of ₹${TARGET_AMOUNT.toLocaleString()}`}
                />
                <StatCard
                  icon={DollarSign}
                  label="Today's Collection"
                  value={`₹${parseInt(data?.user_transaction_stats?.total_amount_collected_today || 0).toLocaleString()}`}
                />
                <StatCard
                  icon={Calendar}
                  label="Total Collection"
                  value={`₹${parseInt(data?.user_transaction_stats?.total_amount || 0).toLocaleString()}`}
                />
              </div>

              {/* Lead Statistics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  icon={Users}
                  label="Total Assigned Leads"
                  value={data?.user_lead_stats?.total_assigned_leads || '0'}
                />
                <StatCard
                  icon={Clock}
                  label="Total Tagged"
                  value={data?.user_lead_stats?.total_tagged || '0'}
                />
                <StatCard
                  icon={Users}
                  label="Non Tagged"
                  value={data?.user_lead_stats?.non_tagged || '0'}
                />
                <StatCard
                  icon={Clock}
                  label="Total Followup"
                  value={data?.user_lead_stats?.total_followup || '0'}
                />
                <StatCard
                  icon={Users}
                  label="Followup Today"
                  value={data?.user_lead_stats?.total_followup_today || '0'}
                />
                <StatCard
                  icon={Clock}
                  label="Tagged Today"
                  value={data?.user_lead_stats?.tagged_today || '0'}
                />
                <StatCard
                  icon={Users}
                  label="Assigned Today"
                  value={data?.user_lead_stats?.assigned_today || '0'}
                />
                <StatCard
                  icon={Phone}
                  label="Today's Callbacks"
                  value={todayFollowupCounts.callbacks}
                  onClick={() => {
                    setTodayLeadTab('callbacks');
                    document.getElementById('today-leads-list')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
                <StatCard
                  icon={Bell}
                  label="Today's Followups"
                  value={todayFollowupCounts.followups}
                  onClick={() => {
                    setTodayLeadTab('followups');
                    document.getElementById('today-leads-list')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </div>

              <div id="today-leads-list" className="border rounded-lg overflow-hidden">
                <div className="flex border-b bg-gray-50">
                  <button
                    type="button"
                    onClick={() => setTodayLeadTab('callbacks')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 ${
                      todayLeadTab === 'callbacks'
                        ? 'border-blue-600 text-blue-600 bg-white'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Callbacks ({todayCallbacks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTodayLeadTab('followups')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 ${
                      todayLeadTab === 'followups'
                        ? 'border-blue-600 text-blue-600 bg-white'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Followups ({todayFollowups.length})
                  </button>
                </div>
                {todayLeadTab === 'callbacks' ? (
                  <TodayLeadTable
                    leads={todayCallbacks}
                    emptyText="No callbacks due today"
                  />
                ) : (
                  <TodayLeadTable
                    leads={todayFollowups}
                    emptyText="No followups due today"
                  />
                )}
              </div>

              {/* Performance Metrics Chart and Leaderboard */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
    <div className="flex justify-between items-center mb-4">
      <h3 className="font-medium">Performance Metrics</h3>
      <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
        <button
          className={`p-1 rounded ${!isTableView ? 'bg-white shadow-sm' : ''}`}
          onClick={() => setIsTableView(false)}
        >
          <BarChart2 size={16} />
        </button>
        <button
          className={`p-1 rounded ${isTableView ? 'bg-white shadow-sm' : ''}`}
          onClick={() => setIsTableView(true)}
        >
          <Table size={16} />
        </button>
      </div>
    </div>
    
    {isTableView ? (
      <div className="overflow-auto max-h-80">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-xs font-medium text-gray-500 px-2 py-1 text-left">Status</th>
              <th className="text-xs font-medium text-gray-500 px-2 py-1 text-right">Count</th>
              <th className="text-xs font-medium text-gray-500 px-2 py-1 text-right">Percentage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {performanceData.map((item, index) => {
              const total = performanceData.reduce((sum, curr) => sum + curr.count, 0);
              const percentage = ((item.count / total) * 100).toFixed(1);
              return (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="text-xs px-2 py-1 text-left">{item.name}</td>
                  <td className="text-xs px-2 py-1 text-right">{item.count}</td>
                  <td className="text-xs px-2 py-1 text-right">{percentage}%</td>
                </tr>
              );
            })}
            <tr className="bg-gray-50 font-medium">
              <td className="text-xs px-2 py-1 text-left">Total</td>
              <td className="text-xs px-2 py-1 text-right">
                {performanceData.reduce((sum, curr) => sum + curr.count, 0)}
              </td>
              <td className="text-xs px-2 py-1 text-right">100%</td>
            </tr>
          </tbody>
        </table>
      </div>
    ) : (
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={performanceData}
            margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="name" 
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#8884d8" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    )}
  </div>

                <div className="border rounded-lg p-3">
                  <h3 className="font-medium mb-4">Sales Leaderboard</h3>
                  <div className="space-y-2">
                    {data?.sales_leaderboard?.map((item, index) => (
                      <LeaderboardRow key={index} {...item} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'break' && (
            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-4">
                <Timer className="inline mr-2" size={20} />
                Break Time Today
              </h3>
              {data?.user_break_metrics?.length > 0 ? (
                <div>
                  <div className="text-2xl font-bold">
                    {formatTime(data.user_break_metrics.reduce((acc, curr) => acc + parseInt(curr.total_time || 0), 0))} 
                  </div>
                  <div className="text-sm text-gray-500">of 60 minutes allowed</div>
                  <div className="mt-4 space-y-2">
                    {data.user_break_metrics.map((item, index) => (
                      <div key={index} className="flex justify-between p-2 bg-gray-50 rounded">
                        <span>{item.type}</span>
                        <span>{formatTime(item.total_time)} minutes</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-gray-500">No break data available</div>
              )}
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-4">
                <AlertTriangle className="inline mr-2" size={20} />
                Late Arrivals This Month
              </h3>
              <div className="text-2xl font-bold">
                {data?.user_attendance_metrics?.late_count || 'No Data'}
              </div>
              <div className="text-sm text-gray-500">of 2 allowed</div>
              {parseInt(data?.user_attendance_metrics?.late_count || 0) > 2 && (
                <div className="mt-2 text-red-500">Exceeded allowed late arrivals!</div>
              )}
            </div>
          )}
        </div>
      </div>

      {selectedLead && (
        <div className="fixed inset-y-0 right-0 w-[420px] bg-white border-l shadow-lg z-50 flex flex-col">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">{selectedLead.name || 'Lead'}</h3>
              <p className="text-xs text-gray-500">ID: {getLeadId(selectedLead)} · {selectedLead.phone}</p>
            </div>
            <button onClick={closeTagPanel} className="text-gray-500 hover:text-gray-700">
              <X size={18} />
            </button>
          </div>
          <div className="p-4 space-y-4 overflow-y-auto">
            <div className="flex gap-2">
              <button
                onClick={(e) => handleCallLead(e, selectedLead.phone)}
                className="flex-1 py-2 text-xs bg-green-50 text-green-700 border border-green-200 rounded"
              >
                Call
              </button>
              <button
                onClick={(e) => handleWhatsApp(e, selectedLead.phone)}
                className="flex-1 py-2 text-xs bg-green-50 text-green-700 border border-green-200 rounded"
              >
                WhatsApp
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 26, label: 'Not Interested' },
                { id: 3, label: 'No Answer' },
                { id: 42, label: 'Ringing' },
                { id: 24, label: 'Follow Up' },
                { id: 16, label: 'Call Back' },
                { id: 23, label: 'Interested' },
                { id: 14, label: 'Not Connected' },
              ].map((button) => (
                <button
                  key={button.id}
                  onClick={() => setUpdateStatusType(button.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded ${
                    Number(updateStatusType) === button.id
                      ? 'bg-blue-700 text-white'
                      : 'text-white bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {button.label}
                </button>
              ))}
            </div>
            <select
              value={updateStatusType || ''}
              onChange={(e) => setUpdateStatusType(e.target.value ? Number(e.target.value) : null)}
              className="w-full p-2 border rounded text-sm"
            >
              <option value="">Select Status</option>
              {dropdownData?.status_type?.map((status) => (
                <option key={status.id} value={status.id}>{status.name}</option>
              ))}
            </select>
            {(Number(updateStatusType) === 24 || Number(updateStatusType) === 16) && (
              <DatePicker
                selected={updateNextFollowupDate}
                onChange={(date) => setUpdateNextFollowupDate(date)}
                showTimeSelect
                timeIntervals={15}
                minDate={new Date()}
                dateFormat="MMM d, h:mm aa"
                className="w-full p-2 border rounded text-sm"
                placeholderText="Next follow-up date"
              />
            )}
            <textarea
              value={updateRemark}
              onChange={(e) => setUpdateRemark(e.target.value)}
              placeholder="Add a remark..."
              rows={4}
              className="w-full p-2 border rounded resize-none text-sm"
            />
            <button
              onClick={handleUpdateLead}
              className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2 text-sm"
            >
              Update
              <BookCheck size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default SalesDashboard;