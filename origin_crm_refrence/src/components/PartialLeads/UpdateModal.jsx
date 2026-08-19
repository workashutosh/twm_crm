import React, { useState, useEffect, useContext } from 'react';
import apiInstance from "@api/apiInstance";
import { AppContext } from "@context/AppContext";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import {CircleX } from "lucide-react";


const UpdateModal = ({ onClose, selectedRow, dropdownData }) => {
    const [formData, setFormData] = useState({ ...selectedRow });
    const { activeUserData } = useContext(AppContext);
    const [loaderActive, setLoaderActive] = useState(false);
    
    // Initialize dropdown states with proper format - removed amount_Range and option_Type
    const [dropdownStates, setDropdownStates] = useState({
        language_chosen: { label: selectedRow?.language_chosen, value: selectedRow?.language_chosen },
        state: { label: selectedRow?.state, value: selectedRow?.state }
    });

    const [leadhistorydata, setLeadHistorydata] = useState([])

    const animatedComponents = makeAnimated();

    const customStyles = {
        multiValue: (provided) => ({
            ...provided,
            backgroundColor: '#0052CC',
            fontSize: '10px',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center'
        }),
        multiValueLabel: (provided) => ({
            ...provided,
            color: 'white',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontSize: '10px',
        }),
        multiValueRemove: (provided) => ({
            ...provided,
            cursor: 'pointer',
        }),
        control: (provided) => ({
            ...provided,
            display: 'flex',
            flexWrap: 'nowrap',
            minHeight: '33px',
            height: '33px',
            width: '200px',
        }),
        valueContainer: (provided) => ({
            ...provided,
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            minHeight: '40px',
            height: '40px',
        }),
    };


    const Option = ({ children, ...props }) => {
        return (
            <components.Option {...props}>
                <input
                    type="checkbox"
                    checked={props.isSelected}
                    onChange={() => null}
                />{" "}
                {children}
            </components.Option>
        );
    };

    // Update all states when selectedRow changes - removed amount_Range and option_Type
    useEffect(() => {
        setFormData({ ...selectedRow });
        setDropdownStates({
            language_chosen: { label: selectedRow?.language_chosen, value: selectedRow?.language_chosen },
            state: { label: selectedRow?.state, value: selectedRow?.state }
        });
    }, [selectedRow]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevData => ({
            ...prevData,
            [name]: value
        }));
    };

    const handleDropdownChange = (name, selectedOption) => {
        // Update both dropdown states and formData simultaneously
        setDropdownStates(prevStates => ({
            ...prevStates,
            [name]: selectedOption
        }));
        
        setFormData(prevData => ({
            ...prevData,
            [name]: selectedOption.value
        }));
    };

    const fetchData = async ({lead_id}) => {
      setLoaderActive(true);
      try {
        const response = await apiInstance(`/updateLead.php?lead_id=${lead_id}`, 'GET');
        setLeadHistorydata(response.data?.data);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoaderActive(false);
      }
    };

    // Initial fetch without filters
    useEffect(() => {
        if (selectedRow?.ID) { 
          fetchData({ lead_id: selectedRow.ID });
        }
      }, [selectedRow]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const user_id = activeUserData?.user_id?.replace('LNUSR', '');
        
        const requestBody = {
            ...formData,
            updated_by: user_id,
            // Removed amount_Range and option_Type
            language_chosen: dropdownStates.language_chosen.value,
            state: dropdownStates.state.value
        };

        const response = await apiInstance('/updateLead.php', 'POST', requestBody);
        if (response.status === 200) {
            alert('Lead Updated Successfully');
            onClose();
        }
    };

    return (
        <div className="mt-3 bg-white w-full rounded shadow-lg h-screen z-50 overflow-y-auto">
            <div className="modal-content py-3 text-left px-5 ">
                <div className="flex">
                    <h2 className="text-xl font-bold mb-3 border-r-2 border-gray-400 pr-2">Update Information</h2>
                </div>

                {/* Form section */}
                <form onSubmit={handleSubmit} className="p-4">
                    <div className="grid grid-cols-3 gap-4">
                        {/* Name Input */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700">Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name || ''}
                                onChange={handleChange}
                                className="mt-1 block w-full border border-gray-300 p-2"
                            />
                        </div>

                        {/* Phone Input - now editable */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700">Phone</label>
                            <input
                                type="text"
                                name="phone"
                                value={formData.phone || ''}
                                onChange={handleChange}
                                className="mt-1 block w-full border border-gray-300 p-2"
                            />
                        </div>

                        {/* Email Input */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700">Email</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email || ''}
                                onChange={handleChange}
                                className="mt-1 block w-full border border-gray-300 p-2"
                            />
                        </div>

                        {/* Submission Date Input - now editable */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700">Submission Date</label>
                            <input
                                type="date"
                                name="Submission_Date"
                                value={formData.Submission_Date?.split(' ')[0] || ''}
                                onChange={handleChange}
                                className="mt-1 block w-full border border-gray-300 p-2"
                            />
                        </div>

                        {/* IP Input - now editable */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700">IP</label>
                            <input
                                type="text"
                                name="ip"
                                value={formData.ip || ''}
                                onChange={handleChange}
                                className="mt-1 block w-full border border-gray-300 p-2"
                            />
                        </div>

                        <div className="flex flex-col pb-3">
                            {/* Empty space for grid alignment */}
                        </div>
                    </div>

                    {/* Dropdowns Section - Removed Amount Range and Option Type */}
                    <div className="flex gap-6 pt-4 flex-wrap">
                        {/* Language Chosen Dropdown */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700 pb-1">Language Chosen</label>
                            <Select
                                options={dropdownData?.language?.map((item) => ({
                                    label: item,
                                    value: item,
                                }))}
                                closeMenuOnSelect={false}
                                components={{ AnimatedMulti: animatedComponents }}
                                styles={customStyles}
                                value={dropdownStates.language_chosen}
                                onChange={(value) => handleDropdownChange('language_chosen', value)}
                                placeholder="Language"
                                className="text-xs"
                            />
                        </div>

                        {/* State Dropdown */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700 pb-1">State</label>
                            <Select
                                options={dropdownData?.state?.map((item) => ({
                                    label: item,
                                    value: item,
                                }))}
                                closeMenuOnSelect={false}
                                components={{ AnimatedMulti: animatedComponents }}
                                styles={customStyles}
                                value={dropdownStates.state}
                                onChange={(value) => handleDropdownChange('state', value)}
                                placeholder="State"
                                className="text-xs"
                            />
                        </div>
                    </div>

                    {/* Submit Buttons */}
                    <div className="col-span-2 flex justify-end pt-2 border-t border-gray-400 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="mr-2 bg-gray-300 text-gray-800 py-1 px-4 rounded"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="bg-[#0052CC] text-white py-1 px-4 rounded"
                        >
                            Update
                        </button>
                    </div>
                </form>

                {/* Lead History section - Always shown below the form */}
                <div className='mt-4 border-t pt-4'>
                    <div className='flex justify-between text-sm border-b pb-2'>
                        <p className="font-medium">Lead History for: {selectedRow?.name}</p>
                    </div>
                    <div>
                        <div className="overflow-x-auto mt-2">
                            <table className="min-w-full table-auto border-collapse border border-gray-300">
                                <thead className="bg-gray-100 text-sm font-medium text-gray-700">
                                    <tr>
                                        <th className="border border-gray-300 px-4 py-2 text-left">Date</th>
                                        <th className="border border-gray-300 px-4 py-2 text-left">Remark</th>
                                        <th className="border border-gray-300 px-4 py-2 text-left">Status</th>
                                        <th className="border border-gray-300 px-4 py-2 text-left">Added By</th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm text-gray-600">
                                    {leadhistorydata.length > 0 ? (
                                        leadhistorydata.map((entry, index) => (
                                            <tr key={index} className="hover:bg-gray-50">
                                                <td className="border border-gray-300 px-4 py-2">{entry.date}</td>
                                                <td className="border border-gray-300 px-4 py-2">{entry.remark}</td>
                                                <td className="border border-gray-300 px-4 py-2">{entry.status_name}</td>
                                                <td className="border border-gray-300 px-4 py-2">{entry.added_by}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td
                                                colSpan="4"
                                                className="border border-gray-300 px-4 py-2 text-center text-gray-500"
                                            >
                                                No records found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UpdateModal;