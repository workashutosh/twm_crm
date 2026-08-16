import React, { useState, useEffect } from 'react';
import DateRangePicker from '@common/DateRangePicker';
import apiInstance from '@api/apiInstance';

const BreakReportSection = ({ filterSelectedValues }) => {
  const [reportData, setReportData] = useState(null);

  const fetchReportData = async () => {
    try {
      // Only include dates in payload if they exist
      const payload = {};
      if (filterSelectedValues.start_date) {
        payload.start_date = filterSelectedValues.start_date;
      }
      if (filterSelectedValues.end_date) {
        payload.end_date = filterSelectedValues.end_date;
      }

      const response = await apiInstance('/breakReport.php', 'POST', payload);
      setReportData(response.data?.data);
    } catch (error) {
      console.error('Error fetching break report:', error);
    }
  };
  console.log(reportData)

  useEffect(() => {
    fetchReportData();
  }, [filterSelectedValues]); 

  if (!reportData) {
    return <div>Loading break report...</div>;
  }

  // Utility function to convert seconds to hours and minutes
const formatTime = (seconds) => {
  if (!seconds && seconds !== 0) return '0m'; // Handle null/undefined
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

  const { collective } = reportData;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2>Break Report</h2>

      {/* Optional: Show period */}
      {reportData.period && (
        <p>
          <strong>Period:</strong>{' '}
          {typeof reportData.period === 'object'
            ? `${reportData.period.from} to ${reportData.period.to}`
            : reportData.period}
        </p>
      )}

      {/* Data Table */}
      <div style={{ overflowX: 'auto' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '10px',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#f4f4f4', textAlign: 'left' }}>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Name</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Tea (min)</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Washroom (min)</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Lunch (min)</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Prayer (min)</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Meeting (min)</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Total</th>
            </tr>
          </thead>
          <tbody>
  {collective && collective.length > 0 ? (
    collective.map((row, index) => {
      // Calculate total time in seconds (assuming input is in seconds)
      const totalTime = (Number(row.tea) ?? 0) + (Number(row.washroom) ?? 0) + (Number(row.lunch) ?? 0) + (Number(row.prayer) ?? 0) + (Number(row.meeting) ?? 0);
      
      return (
        <tr key={`${row.user_full_name}-${index}`} style={{ borderBottom: '1px solid #eee' }}>
          <td style={{ padding: '4px', border: '1px solid #ddd' }}>{row.user_full_name || 'N/A'}</td>
          <td style={{ padding: '4px', border: '1px solid #ddd', textAlign: 'center' }}>{formatTime(row.tea)}</td>
          <td style={{ padding: '4px', border: '1px solid #ddd', textAlign: 'center' }}>{formatTime(row.washroom)}</td>
          <td style={{ padding: '4px', border: '1px solid #ddd', textAlign: 'center' }}>{formatTime(row.lunch)}</td>
          <td style={{ padding: '4px', border: '1px solid #ddd', textAlign: 'center' }}>{formatTime(row.prayer)}</td>
          <td style={{ padding: '4px', border: '1px solid #ddd', textAlign: 'center' }}>{formatTime(row.meeting)}</td>
          <td style={{ padding: '4px', border: '1px solid #ddd', textAlign: 'center' }}>{formatTime(totalTime)}</td>
        </tr>
      );
    })
  ) : (
    <tr>
      <td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
        No data available
      </td>
    </tr>
  )}
</tbody>
        </table>
      </div>
    </div>
  );
};

export default BreakReportSection;