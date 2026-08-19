import React from 'react';
import { Pie, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title
);

const Charts = ({ pieChartData, lineGraphData }) => {
  // Pie Chart Data
  const pieData = {
    labels: pieChartData.map((item) => item.added_by),
    datasets: [
      {
        label: 'Total Amount',
        data: pieChartData.map((item) => item.total_amount),
        backgroundColor: [
          '#FF6384',
          '#36A2EB',
          '#FFCE56',
          '#4BC0C0',
          '#9966FF',
          '#FF9F40',
          '#C9CBCF',
          '#FFCD56',
        ],
        hoverBackgroundColor: [
          '#FF6384',
          '#36A2EB',
          '#FFCE56',
          '#4BC0C0',
          '#9966FF',
          '#FF9F40',
          '#C9CBCF',
          '#FFCD56',
        ],
      },
    ],
  };

  // Line Graph Data
  const lineData = {
    labels: lineGraphData.map((item) => item.week),
    datasets: [
      {
        label: 'Total Amount',
        data: lineGraphData.map((item) => item.total_amount),
        borderColor: '#36A2EB',
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        borderWidth: 2,
        pointRadius: 5,
        pointBackgroundColor: '#36A2EB',
      },
    ],
  };

  // Options for the Pie Chart (legend on the left)
  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'left', 
        align: 'start', 
      },
      title: {
        display: true,
        text: 'Total Amount by Sales Agents',
      },
    },
  };

  // Options for the Line Graph
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Total Amount by Week',
      },
    },
  };

  return (
    <div className="flex flex-col md:flex-row gap-6 p-3 max-w-full mx-auto">
      {/* Pie Chart */}
      <div className="w-full md:w-1/2 h-96 bg-white rounded-lg shadow-md p-3">
        <div className="h-80">
          <Pie data={pieData} options={pieOptions} />
        </div>
      </div>

      {/* Line Graph */}
      <div className="w-full md:w-1/2 h-96 bg-white rounded-lg shadow-md p-3">
        <div className="h-80">
          <Line data={lineData} options={lineOptions} />
        </div>
      </div>
    </div>
  );
};

export default Charts;