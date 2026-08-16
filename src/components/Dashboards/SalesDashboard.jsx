import React, { useEffect, useState, useMemo, useContext } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Clock, Users, AlertTriangle, DollarSign, Target, Calendar, Timer, BarChart2, Table } from "lucide-react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { AppContext } from "@context/AppContext";
import apiInstance from "@api/apiInstance";
import SuccessMessage from "./SuccessMessage";

const SalesDashboard = () => {
  const { activeUserData } = useContext(AppContext);
  const user_id = activeUserData?.user_id?.replace('LNUSR', '');
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('pipeline');
  const [loading, setLoading] = useState(true);
  const [isTableView, setIsTableView] = useState(false);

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

  const getData = async () => {
    try {
      setLoading(true);
      const response = await apiInstance(`/agenDashboard.php?user_id=${user_id}`, 'GET');
      setData(response?.data?.data);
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

  const StatCard = ({ icon: Icon, label, value, subValue }) => (
    <div className="bg-white p-4 rounded-lg border">
      <div className="flex items-center gap-2 text-gray-600 mb-1">
        <Icon size={18} />
        <span className="text-sm">{label}</span>
      </div>
      <div className="text-xl font-bold">{value}</div>
      {subValue && <div className="text-sm text-gray-500 mt-1">{subValue}</div>}
    </div>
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
                  label="February Target Progress"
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
    </section>
  );
};

export default SalesDashboard;