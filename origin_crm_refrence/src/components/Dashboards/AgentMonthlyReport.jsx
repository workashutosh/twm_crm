import React, { useState, useEffect } from 'react';
import apiInstance from '@api/apiInstance'; // Assuming this alias exists, based on SalesDashboard.jsx
import LoaderComponent from '@components/common/LoaderComponent.jsx';

const AgentMonthlyReport = ({ type, userId }) => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            if (!userId) return;

            setLoading(true);
            setError(null);
            try {
                // Default to current month/year are handled by backend if not sent, 
                // but we can send them if we want specific controls later.
                // For now, per requirement: "provide current date or month or year"
                const now = new Date();
                const payload = {
                    user_id: userId,
                    month: now.getMonth() + 1,
                    year: now.getFullYear()
                };

                const response = await apiInstance('/user_monthly_report.php', 'POST', payload);
                if (response.data.status === 'success') {
                    setData(response.data.data);
                } else {
                    setError(response.data.message || 'Failed to fetch data');
                }
            } catch (err) {
                console.error("Error fetching monthly report:", err);
                setError('An error occurred while fetching the report.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [userId, type]); // Re-fetch if userId or type changes (though type just controls view)

    if (loading) return <div className="p-4"><LoaderComponent /></div>;
    if (error) return <div className="p-4 text-red-500">{error}</div>;
    if (!data) return <div className="p-4">No data available.</div>;

    return (
        <div className="p-4 bg-white rounded shadow-sm min-h-[400px]">
            {/* Attendance View */}
            {type === 'attendance' && (
                <div>
                    <h2 className="text-lg font-semibold mb-4 text-gray-800 border-b pb-2">Attendance Report ({data.report_info.month}/{data.report_info.year})</h2>
                    <div className="flex gap-4">
                        <div className="bg-red-50 border border-red-100 p-6 rounded-lg text-center min-w-[200px]">
                            <div className="text-3xl font-bold text-red-600 mb-1">
                                {data.attendance.total_late_arrival_days}
                            </div>
                            <div className="text-sm text-red-800 font-medium uppercase tracking-wide">
                                Late Arrivals
                            </div>
                        </div>
                        {/* Add more attendance metrics here if needed later */}
                    </div>

                    {/* Late Arrivals Table */}
                    <div className="mt-6">
                        <h3 className="text-md font-semibold mb-3 text-gray-700">Late Arrival Details</h3>
                        {data.attendance.late_arrival_details && data.attendance.late_arrival_details.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 border">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Time</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">End Time</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {data.attendance.late_arrival_details.map((item, index) => (
                                            <tr key={index} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {item.at_date}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {item.start_time}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {item.end_time || '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500 italic">No late arrivals recorded.</p>
                        )}
                    </div>
                </div>
            )}

            {/* Break View */}
            {type === 'break' && (
                <div>
                    <h2 className="text-lg font-semibold mb-4 text-gray-800 border-b pb-2">Break Report ({data.report_info.month}/{data.report_info.year})</h2>

                    {data.breaks_daily.length === 0 ? (
                        <p className="text-gray-500 italic">No break records found for this month.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 border">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Breaks</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Duration (Minutes)</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {data.breaks_daily.map((item, index) => (
                                        <tr key={index} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {item.start_date}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {item.total_breaks}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {item.total_duration_minutes}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AgentMonthlyReport;
