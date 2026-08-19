import React, { useEffect, useState, useMemo, useContext } from "react";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Filter, FilterX, Search, SearchX, CircleX, UserPen, BookCheck, Copy, CopyCheck, MessageCircle, Phone } from "lucide-react";
import Select, { components } from 'react-select';
import DateRangePicker from "@common/DateRangePicker";
import { AppContext } from "@context/AppContext";
import { ChevronDown, ChevronUp, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight } from 'lucide-react';
import IMAGES from "@images";
import { useAmount } from "@context/AmountContext";
import AddClientButton from "@common/AddClientButton";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { getLocalStorage } from "@utils/getLocalStorage";
import axios from 'axios';

//tag lead component 

const Followup = () => {
    const [switchState, setSwitchState] = useState("all");
    const [loaderActive, setLoaderActive] = useState(false);
    const [data, setTotalData] = useState([]);
    const [filterVisible, setFilterVisible] = useState(false);
    const [dropdownData, setDropdownData] = useState(null);
    const [daterange, setDaterange] = useState([]);
    const [renderedFilter, setRenderedFilter] = useState(null);
    const [activeFilter, setActiveFilter] = useState(null); 
    const [usersData , setUsersData] = useState(null);
    const { activeUserData } = useContext(AppContext);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRow, setSelectedRow] = useState(null);
    const [updateStatusType , setupdateStatusType] = useState(null);
    const [updateNextFollowupDate , setUpdateNextFollowupDate] = useState(null);
    const [updateRemark , setUpdateRemark] = useState(null);
    const [filterSelectedValues, setSelectedValues] = useState({
      language: [],
      state: [],
      option_type: [],
      amount_range: [],
      utc: [],
      start_date: null,
      end_date: null,
      start_date_recent : null,
      end_date_recent : null,
      start_date_followup : null,
      end_date_followup : null
    });
    const [leadIDFollowupData , setLeadIDFollowupData] = useState(null);
    const [isCopied, setIsCopied] = useState(false);
    const [tempFilter , setTempfilter] = useState([]);
    const { setTaggedCount } = useAmount();

  
    const customStyles = {
      multiValue: (provided) => ({
        ...provided,
        backgroundColor: '#0052CC',
        fontSize: '10px',
        whiteSpace: 'nowrap',
        display: 'flex',
        alignItems: 'center',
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
        minHeight: '35px',
        height: '35px',
      }),
    };

    async function initiateClickToCall(customerNumber) {
      console.log(customerNumber);
  
      if (!/^\d+$/.test(customerNumber)) {
        throw new Error('Phone number must contain only digits (no +, -, or special characters).');
      }
      const username = 'cba946-aad579-301579-5510b0-1d9857';
      const password = '8be9a6-81b2dc-fc2698-73f47b-e310cb';   
      const user_id = activeUserData?.user_id?.replace("LNUSR", "");
  
      try {
        const user_number_response = await apiInstance(`/dailerCred.php?user_id=${user_id}`, 'GET');
        
        if (!user_number_response?.data?.data?.dailer_id) {
          throw new Error('Failed to get dialer credentials');
        }
  
        const agentNumber = user_number_response.data.data.dailer_id;
        console.log('Agent number retrieved:', agentNumber);
    
        const auth = btoa(`${username}:${password}`);
    
        const params = {
          calling_party_a: agentNumber,           // usually the agent / executive
          calling_party_b: customerNumber,        // the destination / customer number
          deskphone:     '00917316920836',
          waittime:      '30',
          CallLimit:     '6516839',
          uid:           '3641'
        };
    
        console.log('Initiating rpdigital API call with params:', params);
        const response = await axios.get(
          'https://indiavoice.rpdigitalphone.com/api_v3/click_to_call_v2',
          {
            params,
            headers: {
              Authorization: `Basic ${auth}`
            },
            timeout: 12000
          }
        );
    
        console.log('rpdigital API response:', response.data);
        return {
          success: true,
          data: response.data,
          status: response.status
        };
      } catch (error) {
        console.error('Error in initiateClickToCall:', error);
        return {
          success: false,
          error: error.response?.data || error.message,
          status: error.response?.status || null
        };
      }
    }


    const fetchDropdownData = async () => {
        setLoaderActive(true);
        try {
          const response = await apiInstance('/dropdowndata.php', 'POST');
          setDropdownData(response.data);
          setUsersData(response.data.users)
        } catch (error) {
          console.error('Error fetching data:', error);
        } finally {
          setLoaderActive(false);
        }
    };

    const fetchData = async (filterToApply = null) => {
      setLoaderActive(true);
      const user_id = activeUserData?.user_id?.replace('LNUSR', '');
      try {
          // Send the tempObject as the body of the POST request
          const response = await apiInstance(`/taggedLeads.php`, 'POST', { user_id, ...filterToApply });
          
          // Filter fresh leads if showFreshLeads is true
          let filteredData = response.data?.data;
  
          filteredData = filteredData.filter(row => 
              row.latest_followup_status || row.latest_followup_date
          );
  
          setTotalData(filteredData);
          setTaggedCount(filteredData?.length)
      } catch (error) {
          console.error('Error fetching data:', error);
      } finally {
          setLoaderActive(false);
      }
    };

    useEffect(() => {
        fetchData();
    }, [activeUserData]);
    
    useEffect(() => {
      const fetchData = async (filterToApply = null) => {
          setLoaderActive(true);
          const user_id = activeUserData?.user_id?.replace('LNUSR', '');
          const lead_id = selectedRow?.ID
          try {
              const response = await apiInstance(`/followupRemark.php?lead_id=${lead_id}`, 'GET');
              
              // Filter the data to only include entries where added_id matches user_id
              const filteredData = response.data?.data.filter(item => item.added_id === user_id);
              setLeadIDFollowupData(filteredData);
          } catch (error) {
              console.error('Error fetching data:', error);
          } finally {
              setLoaderActive(false);
          }
      };
      fetchData();
  }, [selectedRow, activeUserData]);

    useEffect(() => {
        fetchDropdownData();
    }, []);
    
    const handleSearch = (input) => {
      // Get the nested filterSelectedValues
      const filterSelectedValues = input?.filterSelectedValues;
      // Initialize an object for the temporary result
      const tempObject = {};
  
      // Add a check to ensure filterSelectedValues exists
      if (!filterSelectedValues) {
          console.log("No filter values provided");
          return tempObject;
      }
  
      // Process each key in filterSelectedValues
      Object.entries(filterSelectedValues).forEach(([key, value]) => {
          // Check if the value is an array and has items
          if (Array.isArray(value) && value.length > 0) {
              // Format the values based on whether they have label/value structure
              const formattedValues = value
                  .map(item => {
                      // Check if item has value property (for objects with label/value structure)
                      if (item && typeof item === 'object' && 'value' in item) {
                          return `'${item.value}'`;
                      }
                      return null;
                  })
                  .filter(Boolean)
                  .join(' , ');
  
              // Only add to tempObject if there are formatted values
              if (formattedValues) {
                  tempObject[key] = `(${formattedValues})`;
              }
          }
          // Handle date fields that are not null
          else if (value !== null && (key.includes('date'))) {
              tempObject[key] = value;
          }
      });
  
      
      // Call fetchData with the tempObject
      fetchData(tempObject);
      setTempfilter(tempObject);
    };

    const filteredData = React.useMemo(() => {
      let filtered = data;
      
      
      // Then apply search term filter
      if (searchTerm) {
        const lowercasedTerm = searchTerm.toLowerCase();
        filtered = filtered.filter(row =>
          (row.name && row.name.toLowerCase().includes(lowercasedTerm)) ||
          (row.phone && row.phone.toLowerCase().includes(lowercasedTerm)) ||
          (row.latest_followup_status && row.latest_followup_status.toLowerCase().includes(lowercasedTerm))
        );
      }
      
      return filtered;
    }, [data, searchTerm]);

    //reset filters change funtion 
    const handleResetFilters = () => {
        setSelectedValues({
          language: [],
          state: [],
          option_type: [],
          amount_range: [],
          utc: [],
          start_date: null,
          end_date: null,
          start_date_recent : null,
          end_date_recent : null,
          start_date_followup : null,
          end_date_followup : null,
          status_type : null
        });
        setDaterange([]);
        setActiveFilter(null);
        fetchData(null);  
        fetchData(null);
    };

    const handleChange = (selectedOption, field) => {
        setSelectedValues({
          ...filterSelectedValues,
          [field]: selectedOption,
        });
    };  

    const columns = React.useMemo(
      () => [
        // { Header: 'ID', accessor: 'ID' },
        // { Header: 'Name', accessor: 'name' },
         { Header: 'Phone', accessor: 'phone' },
        { Header: 'Email', accessor: 'email', Cell: ({ value }) => value ? value.substring(0, 4) + 'xxxx' : 'None' },
        { Header: 'Tag Date', accessor: 'latest_followup_date', Cell: ({ value }) => value ? value : 'None' },
        { Header: 'Recent Staus', accessor: 'latest_followup_status', Cell: ({ value }) => value ? value : 'None' },
        { Header: 'Assigned By', accessor: 'assigned_by_name' },
        { Header: 'Assigned At', accessor: 'assigned_at' },
        { 
          Header: 'Actions',
          Cell: ({ row }) => {
            const lead = row.original;
            return (
              <div onClick={(e) => e.stopPropagation()} className="flex space-x-2">
                <button>
                        <Phone size={15} color="green"/>
                      </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    // Clean phone number: remove all non-digit characters
                    const cleanPhone = lead.phone?.replace(/\D/g, "");
                    // Remove country code if already present, then add 91
                    const phoneNumber = cleanPhone?.startsWith("91") 
                      ? cleanPhone 
                      : `91${cleanPhone}`;
                    window.open(`https://wa.me/${phoneNumber}`, "_blank");
                  }}
                  className="text-green-600 hover:text-green-800"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                  </svg>
                </button>
                {/* <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    const leadId = lead.ID;
                    
                    if (!leadId) {
                      alert("Lead ID not available");
                      return;
                    }
                    
                    // Extract agent_id from user_id (remove LNUSR prefix if present)
                    let agent_id = activeUserData?.user_id;
                    if (agent_id) {
                      agent_id = agent_id.replace("LNUSR", "");
                      // Convert to integer
                      agent_id = parseInt(agent_id, 10);
                    }
                    
                    if (!agent_id || isNaN(agent_id)) {
                      alert("Unable to identify user. Please refresh the page and try again.");
                      return;
                    }
                    
                    try {
                      // Get auth token from localStorage
                      const localStorageData = getLocalStorage();
                      const authToken = localStorageData?.access_token;
                      
                      if (!authToken) {
                        alert("Authentication token not found. Please log in again.");
                        return;
                      }
                      
                      // Call backend endpoint to open chat using lead_id
                      const response = await fetch("https://wapi.twmresearchalert.com/backendphp/api/openChat.php", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          "Authorization": authToken
                        },
                        credentials: "include",
                        body: JSON.stringify({
                          lead_id: leadId,
                          agent_id: agent_id
                        })
                      });
                      
                      // Check if response is ok
                      if (!response.ok) {
                        const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}: ${response.statusText}` }));
                        throw new Error(errorData?.error || `HTTP ${response.status}: ${response.statusText}`);
                      }
                      
                      const data = await response.json();
                      
                      if (data?.ok && data?.id) {
                        // Open WhatsApp page with contact ID in new window
                        const whatsappUrl = `${window.location.origin}/whatsapp?contact_id=${data.id}`;
                        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                      } else {
                        console.error("Error opening chat:", data?.error);
                        alert(data?.error || "Failed to open chat");
                      }
                    } catch (error) {
                      console.error("Error opening WhatsApp chat:", error);
                      alert(error.message || "Failed to open WhatsApp chat. Please try again.");
                    }
                  }}
                  className="text-green-600 hover:text-green-800"
                  title="Open WhatsApp Chat"
                >
                  <MessageCircle size={14} />
                </button> */}
              </div>
            );
          }
        },
      ],
      []
    );

    const {
      getTableProps,
      getTableBodyProps,
      headerGroups,
      prepareRow,
      page,
      canPreviousPage,
      canNextPage,
      pageOptions,
      pageCount,
      gotoPage,
      nextPage,
      previousPage,
      setPageSize,
      state: { pageIndex, pageSize },
    } = useTable(
      {
        columns,
        data: filteredData,
        initialState: { pageIndex: 0, pageSize: 10 },
      },
      useSortBy,
      usePagination
    );

    const handleUpdate = async () => {  
      const user_id = activeUserData?.user_id?.replace('LNUSR', '');  
      if (!updateStatusType) {  
        alert('Please select a Deposition status');  
        return;  
      }  
      const requestBody = {  
        status: updateStatusType,  
        next_followup_date: updateNextFollowupDate ? new Date(updateNextFollowupDate).toISOString().slice(0, 19).replace('T', ' ') : null,  
        remark: updateRemark,  
        user_id: user_id,  
        lead_id: selectedRow?.ID,  
      };  
      const response = await apiInstance('/followupRemark.php', 'POST', requestBody);  
      if (response.status === 200) {  
        setSwitchState('all');  
        setSelectedRow(null);  
        setUpdateNextFollowupDate(null);  
        setUpdateRemark(null);  
        setupdateStatusType(null);  
        fetchData(tempFilter);  
        gotoPage(pageIndex);  
        alert('Lead Updated Successfully');  
      }  
    };

    // Update renderedFilter when filterSelectedValues or daterange changes
    useEffect(() => {
      const newRenderedFilter = {};
    
      Object.keys(filterSelectedValues).forEach(key => {
        const values = filterSelectedValues[key];
      
        if (key === 'start_date' || key === 'end_date' || key === 'start_date_recent' || key === 'end_date_recent' || key === 'start_date_followup' || key === 'end_date_followup' ) {
          if (values) {
            newRenderedFilter[key] = `${values}`;
          }
        } else {
          if (Array.isArray(values) && values.length > 0) {
            const formattedValues = values.map(item => item.value || item).join("','");
            newRenderedFilter[key] = `('${formattedValues}')`;
          }
        }
      });
    
      setRenderedFilter(newRenderedFilter);
    }, [filterSelectedValues]);

    const handleCopy = (text) => {
      const sanitizedText = text.replace(/\s+/g, ''); 
      navigator.clipboard.writeText(sanitizedText);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000); 
    };

    const markPaid = async ({selectedLead}) => {
          const user_id = activeUserData?.user_id?.replace('LNUSR', '');
          const requestBody = {
            user_id,
            lead_id: selectedLead?.ID,
          };
      
          try {
            const response = await apiInstance('/followupRemark.php', 'PATCH', requestBody);
      
            if (response.status === 200) {
              alert('Congratulations! You have converted a client.');
            }
          } catch (error) {
            console.error('Error updating lead:', error);
            alert('Error updating lead');
          }
    };

    const phoneNumber = selectedRow?.phone?.startsWith('+91')  ? selectedRow?.phone?.slice(4)  : selectedRow?.phone; 
    const sanitizedPhoneNumber = phoneNumber?.replace(/\s+/g, '');
    const countryCode = '91';

    console.log(leadIDFollowupData);


    return (
        <>

          <section className="flex-1 p-2 w-full">
          <div className="w-full bg-white shadow-sm rounded-lg justify-end flex px-3 py-2">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search Input */}
        <div className="flex-1 min-w-[256px] max-w-xs">
          <input 
            type="text" 
            placeholder="Search by Name/Phone"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          
        </div>

        {/* Date Range Pickers */}
        <div className="flex gap-3">
          <DateRangePicker 
            value={{
              startDate: filterSelectedValues?.start_date,
              endDate: filterSelectedValues?.end_date
            }} 
            setValue={(newDateRange) => {
              setSelectedValues(prevValues => ({
                ...prevValues,
                start_date: newDateRange.startDate,
                end_date: newDateRange.endDate
              }));
            }} 
            placeholder="Tag Date" 
          />
          
          <DateRangePicker 
            value={{
              startDate: filterSelectedValues?.start_date_followup,
              endDate: filterSelectedValues?.end_date_followup
            }} 
            setValue={(newDateRange) => {
              setSelectedValues(prevValues => ({
                ...prevValues,
                start_date_followup: newDateRange.startDate,
                end_date_followup: newDateRange.endDate
              }));
            }} 
            placeholder="Followup Date" 
          />
        </div>

        {/* Status Select */}
        <div className="w-48">
          {['status_type'].map((field) => (
            <Select
              key={field}
              options={dropdownData && dropdownData[field]?.map((item) => ({
                label: item.name,
                value: item.id,
              }))}
              isMulti
              closeMenuOnSelect={false}
              styles={customStyles}
              value={filterSelectedValues[field]}
              onChange={(selectedOption) => handleChange(selectedOption, field)}
              placeholder={`Select ${field.replace('_', ' ')}`}
              className="text-xs"
            />
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pl-2">
          <button
            onClick={handleResetFilters}
            className="inline-flex items-center h-8 px-4 text-xs font-medium text-white bg-gray-500 rounded hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200"
          >
            <CircleX size={14} className="mr-1" />
            Clear
          </button>

          
          
          <button
            onClick={() => handleSearch({filterSelectedValues})}
            className="inline-flex items-center h-8 px-4 text-xs font-medium text-white bg-[#0052CC] rounded hover:bg-[#0044AA] focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <Search size={14} className="mr-1" />
            Search
          </button>
          
          <button
            onClick={() => fetchData()}
            className="inline-flex items-center h-8 px-4 text-xs font-medium text-white bg-[#0052CC] rounded hover:bg-[#0044AA] focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <RefreshCcw size={14} className="mr-1" />
            Reload
          </button>
          <AddClientButton />

        </div>
      </div>
          </div>

          {/* the filter div  */}
          <div>
          {filterVisible && switchState === 'all' && (
              <div className="w-full justify-between flex gap-2 rounded-md p-2 mt-1 bg-white shadow-md">

                <div className="flex flex-col gap-2">

                  {/* filter row 1 
                  <div className="flex gap-2">
                  
                  
                  </div> */}


                  {/* filter row 2  */}
                  <div className="flex gap-2">
                    <div className=" flex flex-row gap-2"> 
                    <DateRangePicker 
                      value={{startDate: filterSelectedValues?.start_date_followup, endDate: filterSelectedValues?.end_date_followup}} 
                      setValue={(newDateRange) => {
                        setSelectedValues(prevValues => ({
                          ...prevValues,
                          start_date_followup: newDateRange.startDate,
                          end_date_followup: newDateRange.endDate
                        }));
                      }} 
                      placeholder={"Tag Date"} 
                    />
                    
                    </div>
                      
                  </div>

                </div>

                {/* Button div  */}
                <div className="flex gap-1 h-[25px] mt-1">
                  <button 
                    className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-xs"
                    onClick={() => handleSearch({filterSelectedValues})}  
                  >
                    <Search size={16} />
                    Search
                  </button>
                  <button 
                    className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-xs"
                    onClick={handleResetFilters}
                  >
                    <SearchX size={16} />
                    Reset
                  </button>
                </div>

              </div>
          )}
          </div>

         {/* The table div  */}
         {switchState === 'all' && (
           <div className="w-full border p-1 mt-1 bg-white text-black shadow-sm rounded-md">
           <div className="w-full">
             <div className="overflow-x-auto">
               <table {...getTableProps()} className="min-w-full">
                 <thead>
                   {headerGroups.map(headerGroup => (
                     <tr {...headerGroup.getHeaderGroupProps()}>
                       {headerGroup.headers.map(column => (
                         <th
                           {...column.getHeaderProps(column.getSortByToggleProps())}
                           className="px-4 py-2 text-left text-sm font-medium text-gray-500 border-b border-gray-200"
                         >
                           <div className="flex items-center space-x-1">
                             <span>{column.render('Header')}</span>
                             <span>
                               {column.isSorted ? (
                                 column.isSortedDesc ? (
                                   <ChevronDown className="w-4 h-4" />
                                 ) : (
                                   <ChevronUp className="w-4 h-4" />
                                 )
                               ) : (
                                 ''
                               )}
                             </span>
                           </div>
                         </th>
                       ))}
                     </tr>
                   ))}
                 </thead>
                 <tbody {...getTableBodyProps()}>
                   {page.map(row => {
                     prepareRow(row);
                     return (
                       <tr
                         {...row.getRowProps()}
                         className="hover:bg-gray-50 cursor-pointer border-b border-gray-200"
                         onClick={() => {
                           setSelectedRow(row.original);
                           setSwitchState('update');
                         }}
                       >
                         {row.cells.map(cell => (
                           <td {...cell.getCellProps()} className="px-4 py-4 text-sm text-gray-900">
                             {cell.render('Cell')}
                           </td>
                         ))}
                       </tr>
                     );
                   })}
                 </tbody>
               </table>
             </div>
     
             <div className="py-3 px-2 flex items-center justify-between">
               <div className="flex items-center space-x-2">
                 <button
                   onClick={() => gotoPage(0)}
                   disabled={!canPreviousPage}
                   className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                 >
                   <ChevronsLeft className="w-5 h-5" />
                 </button>
                 <button
                   onClick={() => previousPage()}
                   disabled={!canPreviousPage}
                   className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                 >
                   <ChevronLeft className="w-5 h-5" />
                 </button>
                 <span className="text-sm text-gray-700">
                   Page <strong>{pageIndex + 1}</strong> of <strong>{pageOptions.length}</strong>
                 </span>
                 <button
                   onClick={() => nextPage()}
                   disabled={!canNextPage}
                   className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                 >
                   <ChevronRight className="w-5 h-5" />
                 </button>
                 <button
                   onClick={() => gotoPage(pageCount - 1)}
                   disabled={!canNextPage}
                   className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                 >
                   <ChevronsRight className="w-5 h-5" />
                 </button>
               </div>
     
               <select
                 value={pageSize}
                 onChange={e => setPageSize(Number(e.target.value))}
                 className="text-sm border border-gray-300 rounded-md px-2 py-1"
               >
                 {[10, 20, 30, 40, 50].map(size => (
                   <option key={size} value={size}>
                     Show {size}
                   </option>
                 ))}
               </select>
             </div>
     
             <div className="text-sm text-gray-500 px-2">
               {data.length} contacts in total
             </div>
           </div>
         </div>
         )}

          {/* The Update Div  */}
          {switchState === 'update' && (
          <div className="p-6 bg-gray-50">
          <div className="flex gap-6">
            {/* Lead Details Card */}
            <div className="w-[25%] bg-white rounded-lg shadow-lg border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-blue-700">Lead Details</h2>
                  {/* <img
                    src={IMAGES.Whatsapp}
                    alt="WhatsApp"
                    className="h-5 w-5 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => window.open(`https://wa.me/${countryCode}${sanitizedPhoneNumber}`, '_blank')}
                  /> */}
                </div>
              </div>
              <div className="p-4">
                <div className="space-y-4">
                  {[
                    'ID',
                    'name',
                    'phone',
                    'state',
                    'utc',
                    //'Submission_Date',
                    'latest_followup_date',
                    //'option_Type',
                    //'amount_Range',
                    'assign_remark',
                    'assigned_at',
                    'assigned_by_name',
                    //'ip',
                    'language_chosen',
                  ].map((key) => (
                    <div key={key} className="group">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">{key}</label>
                      <div className="mt-1">
                        {key === 'phone' ? (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-900">{selectedRow[key]}</span>
                            <button
                              onClick={() => {
                                const phoneNumber = selectedRow[key]?.startsWith('+91')
                                  ? selectedRow[key].slice(4)
                                  : selectedRow[key];
                                handleCopy(phoneNumber);
                              }}
                              className="text-blue-600 hover:text-blue-800 transition-colors"
                            >
                              {isCopied ? <CopyCheck size={14} /> : <Copy size={14} />}
                            </button>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-900">{selectedRow[key]}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
    
            {/* Lead Update and History Section */}
            <div className="flex-1 space-y-6">
              {/* Update Section */}
              <div className="bg-white rounded-lg shadow-lg border border-gray-200">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-blue-700">Add Disposition</h2>
                    <CircleX 
                      size={20} 
                      className="text-gray-400 hover:text-gray-600 cursor-pointer transition-colors" 
                      onClick={() => { setSelectedRow(null); setSwitchState('all'); }}
                    />
                  </div>
                </div>
                <div className="p-4">
                  <div className="space-y-6">
                    {/* Status Selection */}
                    <div className="flex items-center gap-4">
                      <select
                        value={updateStatusType}
                        onChange={(e) => setupdateStatusType(e.target.value)}
                        className="px-3 py-2 outline-none bg-white border border-gray-300 rounded-md shadow-sm text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Select Status</option>
                        {dropdownData?.status_type.filter((status) => 
                          status.name !== "Free Trail" && status.name !== "paid client"
                        )
                        .map((status) => (
                          <option key={status.id} value={status.id}>{status.name}</option>
                        ))}
                      </select>
                      
                      <div className="flex gap-2 flex-wrap">
                        {[
                          { id: 26, label: 'Not Interested' },
                          { id: 3, label: 'No Answer' },
                          { id: 24, label: 'Follow Up' },
                          { id: 16, label: 'Call Back' },
                          { id: 23, label: 'Interested' },
                          { id: 14, label: 'Not Connected' },
                        ].map((button) => (
                          <button
                            key={button.id}
                            onClick={() => setupdateStatusType(button.id)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                          >
                            {button.label}
                          </button>
                        ))}
                        <button className="px-3 py-1.5 text-sm font-medium rounded bg-green-500 text-white hover:bg-green-600"
                          onClick={() => markPaid({selectedRow})}
                          >Mark as paid client</button>
                      </div>
                    </div>

                    {(updateStatusType === 24 || updateStatusType === 16) && (
                      <div className="max-w-xs">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Next Follow-up Date & Time
                        </label>
                        <DatePicker
                          selected={updateNextFollowupDate ? new Date(updateNextFollowupDate) : null}
                          onChange={(date) => setUpdateNextFollowupDate(date)}
                          showTimeSelect
                          timeFormat="HH:mm"
                          timeIntervals={15}
                          timeCaption="Time"
                          dateFormat="MMMM d, yyyy h:mm aa"
                          minDate={new Date()}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholderText="Select date and time"
                        />
                      </div>
                    )}
                      
                    {/* Remarks */}
                    <div>
                      <textarea
                        value={selectedRow.remark}
                        onChange={(e) => setUpdateRemark(e.target.value)}
                        placeholder="Add a remark..."
                        rows={4}
                        className="w-full px-3 py-2 outline-none border border-gray-300 rounded-md shadow-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <div className="flex justify-end mt-3">
                        <button
                          onClick={handleUpdate}
                          className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        >
                          Update
                          <BookCheck size={16} className="ml-2" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
    
              {/* History Section */}
              <div className="bg-white rounded-lg shadow-lg border border-gray-200">
                <div className="p-4 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-blue-700">Lead History</h2>
                </div>
                <div className="p-4">
                  {leadIDFollowupData && leadIDFollowupData.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-left">Lead ID</th>
                            <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-left">Added By</th>
                            <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-left">Date</th>
                            <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-left">Next Followup</th>
                            <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-left">Remark</th>
                            <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-left">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {leadIDFollowupData.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3 text-sm text-gray-900">{item.lead_id}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">{item.added_by}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">{item.date || 'None'}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">{item.next_followup_date || 'None'}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">{item.remark || 'None'}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">{item.status_name || 'None'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-center text-sm text-gray-500 py-4">No history found.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
          )}

          </section>

        </>
      );
};

export default Followup;