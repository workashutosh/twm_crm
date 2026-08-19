import  { useState } from 'react';
import { CircleX, BookCheck, Copy, CopyCheck } from 'lucide-react';
import IMAGES from "@images";

const UpdateLeadComponent = ({ dropdownData, selectedRow }) => {
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState(selectedRow?.remark || '');
  const [isCopied, setIsCopied] = useState(false);
  

  const phoneNumber = selectedRow?.phone?.startsWith('+91') ? selectedRow?.phone?.slice(4) : selectedRow?.phone;
  const sanitizedPhoneNumber = phoneNumber?.replace(/\s+/g, '');
  const countryCode = '91';

  const handleCopy = (   text) => {
    const sanitizedText = text.replace(/\s+/g, '');
    navigator.clipboard.writeText(sanitizedText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleUpdate = async () => {
    try {
      // You may want to implement your API call here
      // For now, just show an alert
      alert('Lead Updated Successfully');
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  return (
    <div>
      <div className="w-full flex gap-3 mt-2 select-none">
        {/* Lead Details */}
        <div className="w-[20%] rounded-lg bg-white border border-gray-200 shadow-lg p-4">
          <div className="flex items-center gap-2 justify-center mb-2">
            <h4 className="text-[#0052CC] text-lg font-semibold uppercase">Lead Details</h4>
            <img
              src={IMAGES.Whatsapp}
              alt="WhatsApp icon"
              className="h-6 w-6 mr-2 cursor-pointer"
              onClick={() => window.open(`https://wa.me/${countryCode}${sanitizedPhoneNumber}`, '_blank')}
            />
          </div>
          <hr className="my-2 border-gray-300" />
          <div className="flex flex-col p-2 gap-3">
            {[
              'lead_id',
              'name',
              'phone',
              'state',
              'utc',
              'Submission_Date',
              'latest_followup_date',
              'option_Type',
              'amount_Range',
              'assign_remark',
              'assigned_at',
              'assigned_by_name',
              'ip',
              'language_chosen',
            ].map((key) => (
              <div key={key} className="flex flex-col">
                <strong className="text-[#0052CC] text-xs font-medium capitalize">{key}:</strong>
                {key === 'phone' ? (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-800">{selectedRow[key]}</span>
                    <button
                      onClick={() => {
                        const phoneNumber = selectedRow[key]?.startsWith('+91')
                          ? selectedRow[key].slice(4)
                          : selectedRow[key];
                        handleCopy(phoneNumber);
                      }}
                      className="text-blue-500 flex items-center hover:text-blue-700 transition-colors duration-200"
                      aria-label="Copy Phone Number"
                    >
                      {isCopied ? <CopyCheck size={15} /> : <Copy size={15} />}
                    </button>
                  </div>
                ) : (
                  <span className="font-semibold text-sm text-gray-800">{selectedRow[key]}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Lead Update */}
        <div className="w-[82%] text-[#0052CC] rounded border border-gray-300 shadow-md p-2">
          <div className="flex justify-between">
            <h4 className="text-md font-semibold">Lead Update</h4>
            <CircleX 
              size={24} 
              className="cursor-pointer" 
              onClick={() => window.dispatchEvent(new CustomEvent('switchToAll'))} 
            />
          </div>

          <hr />

          <div className="flex flex-col mt-4 gap-4">
            <div className="flex flex-row gap-4">
              <div className="flex-grow flex items-center">
                <select
                  value={updateStatusType || ''}
                  onChange={(e) => setUpdateStatusType(e.target.value)}
                  className="text-[16px] shadow-md p-2 border border-gray-300 rounded-md focus:outline-none focus:ring focus:ring-blue-300 transition duration-200 ease-in-out"
                >
                  <option value="">Select Status</option>
                  {dropdownData?.status_type?.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>

                <div className="ml-4">
                  <div className="flex gap-2 mt-1">
                    <button
                      className="border text-sm p-2 rounded bg-blue-600 text-white hover:bg-blue-500 transition duration-200 ease-in-out"
                      onClick={() => setUpdateStatusType('26')}
                    >
                      Not Interested
                    </button>
                    <button
                      className="border text-sm p-2 rounded bg-blue-600 text-white hover:bg-blue-500 transition duration-200 ease-in-out"
                      onClick={() => setUpdateStatusType('3')}
                    >
                      No Answer
                    </button>
                    <button
                      className="border text-sm p-2 rounded bg-blue-600 text-white hover:bg-blue-500 transition duration-200 ease-in-out"
                      onClick={() => setUpdateStatusType('24')}
                    >
                      Follow Up
                    </button>
                    <button
                      className="border text-sm p-2 rounded bg-blue-600 text-white hover:bg-blue-500 transition duration-200 ease-in-out"
                      onClick={() => setUpdateStatusType('23')}
                    >
                      Interested
                    </button>
                    <button
                      className="border text-sm p-2 rounded bg-blue-600 text-white hover:bg-blue-500 transition duration-200 ease-in-out"
                      onClick={() => setUpdateStatusType('14')}
                    >
                      Not Connected
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {(updateStatusType === '24' || updateStatusType === '16') && (
              <div className="px-3 py-2 mt-2 w-full max-w-xs border border-gray-300 rounded">
                <label className="text-[15px] font-semibold block mb-1">
                  Next Follow-up Date:
                </label>
                <input
                  type="date"
                  value={updateNextFollowupDate || ''}
                  onChange={(e) => setUpdateNextFollowupDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="text-[15px] w-full border border-gray-300 p-2 rounded-md focus:outline-none focus:ring focus:ring-blue-300 transition duration-200 ease-in-out"
                />
              </div>
            )}

            <div className="flex flex-col gap-2 w-full">
              <textarea
                value={updateRemark}
                onChange={(e) => setUpdateRemark(e.target.value)}
                placeholder="Add a remark..."
                className="text-md p-2 mt-3 border border-gray-300 shadow-md rounded-md w-full resize-none focus:outline-none focus:ring focus:ring-blue-300 transition duration-200 ease-in-out"
              />
              <div className="flex justify-end py-1">
                <button
                  className="bg-[#0052CC] max-w-[80px] uppercase text-white p-2 rounded-md flex gap-1 cursor-pointer text-xs"
                  onClick={handleUpdate}
                >
                  Update
                  <BookCheck size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Lead history */}
          <div className="mt-2 rounded border border-gray-300 shadow-md p-2">
            <h4 className="text-[12px] mb-2 text-center text-[#0052CC] font-bold">LEAD HISTORY</h4>
            <hr />
            <p className="text-center text-sm">No history found.</p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default UpdateLeadComponent;