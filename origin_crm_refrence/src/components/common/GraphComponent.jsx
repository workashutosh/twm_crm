import React from "react";
import { Bar, Pie, Doughnut } from "react-chartjs-2"; // Removed 'forskningsmetoder'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

// Simple Graph Component to show key team metrics
const GraphComponent = ({ graphData }) => {
  const { user_data_metrics, user_attendance_metrics, user_break_metrics, sales_leaderboard } = graphData;

  // Basic Sales Data (Top 5 performers)
  const salesData = {
    labels: user_data_metrics.slice(0, 5).map(item => item.name),
    datasets: [{
      label: "Sales",
      data: user_data_metrics.slice(0, 5).map(item => item.status_count),
      backgroundColor: "#4F46E5",
    }]
  };

  // Attendance Data (Late counts)
  const attendanceData = {
    labels: user_attendance_metrics.map(item => item.name),
    datasets: [{
      label: "Times Late",
      data: user_attendance_metrics.map(item => item.late_count),
      backgroundColor: "#4F46E5",
    }]
  };

  // Break Time Data (Lunch breaks only)
  const lunchBreaks = user_break_metrics.filter(item => item.type === "lunch");
  const breakData = {
    labels: lunchBreaks.map(item => item.name),
    datasets: [{
      data: lunchBreaks.map(item => item.total_time),
      backgroundColor: "#10B981",
    }]
  };

  // Top Sales Performers
  const leaderboardData = {
    labels: sales_leaderboard.slice(0, 5).map(item => item.name),
    datasets: [{
      data: sales_leaderboard.slice(0, 5).map(item => item.amount),
      backgroundColor: ["#4F46E5", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899"],
    }]
  };

  // Simple Chart Options
  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "bottom" },
      tooltip: { 
        callbacks: {
          label: (context) => `${context.label}: ${context.raw}`
        }
      }
    }
  };

  return (
    <div className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sales Chart */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Team Sales</h3>
          <div className="h-64">
            <Bar data={salesData} options={chartOptions} />
          </div>
        </div>

        {/* Attendance Chart */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Attendance</h3>
          <div className="h-64">
            <Bar data={attendanceData} options={chartOptions} />
          </div>
        </div>

        {/* Break Times Chart */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Lunch Breaks</h3>
          <div className="h-64">
            <Pie data={breakData} options={chartOptions} />
          </div>
        </div>

        {/* Top Performers Chart */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Top 5 Sellers</h3>
          <div className="h-64">
            <Doughnut data={leaderboardData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default GraphComponent;