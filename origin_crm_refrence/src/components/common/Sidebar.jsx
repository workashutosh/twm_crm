import React, { useContext, useState, useEffect, useCallback } from 'react';
import { useLocation, Link, useNavigate } from "react-router-dom";
import { AppContext } from "@context/AppContext";
import { useAmount } from "@context/AmountContext";
import secureLocalStorage from "react-secure-storage";
import axiosInstance from "@api/axiosInstance";
import axios from 'axios';
import { 
  Home, 
  BarChart2, 
  UserRound, 
  Crown,
  Tag, 
  LayoutDashboard, 
  Phone, 
  Bell,
  NotebookTabs,
  ClipboardList, 
  ArrowLeftRight,
  Menu,
  ChartArea,
  ChevronLeft,
  LogOut,
  Send,
  FileClock,
  HeartHandshake,
  Clock10,
  AlignHorizontalDistributeCenter,
  Library,
  ChevronDown,
  BarChart,
  Users,
  MessageCircle,
  CheckCircle2
} from 'lucide-react';
import logo1 from "../../../public/logomain.png";

const MenuItem = ({ path, icon: Icon, label, isSidebarVisible, isActive, subItems, pathname, externalUrl }) => {
  const [isOpen, setIsOpen] = useState(false);
// opens the external url in a new tab
  const handleClick = (e) => {
    if (externalUrl) {
      e.preventDefault();
      window.open(externalUrl, '_blank', 'noopener,noreferrer');
    } else if (path === '/whatsapp') {
      // Open WhatsApp in new window
      e.preventDefault();
      const whatsappUrl = `${window.location.origin}${path}`;
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (subItems) {
    return (
      <div>
        <div 
          onClick={() => setIsOpen(!isOpen)}
          className={`
            flex items-center justify-between gap-4 px-2 py-2 mb-1 mx-2 rounded-lg cursor-pointer
            transition-all duration-200 ease-in-out hover:bg-gray-100 text-gray-600 hover:text-gray-900
            ${isActive ? 'bg-blue-50 text-[#0052CC]' : ''}
          `}
        >
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-8 h-8">
              <Icon size={18} />
            </div>
            {isSidebarVisible && (
              <span className="text-sm font-medium break-words leading-tight">
                {label}
              </span>
            )}
          </div>
          {isSidebarVisible && (
            <ChevronDown 
              size={16} 
              className={`transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} text-gray-500`} 
            />
          )}
        </div>
        {isOpen && isSidebarVisible && (
          <div className="ml-2">
            {subItems.map((item) => (
              <Link key={item.path} to={item.path}>
                <div className={`
                  flex items-center gap-2 py-2 px-4 text-sm rounded-lg cursor-pointer mb-1
                  transition-all duration-200 ease-in-out
                  ${pathname === item.path 
                    ? 'bg-blue-50 text-[#0052CC]' 
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'}
                `}>
                  {item.icon && <item.icon size={16} />}
                  {item.label}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Handle external URL or WhatsApp (opens in new window)
  if (externalUrl || path === '/whatsapp') {
    return (
      <div 
        onClick={handleClick}
        className={`
          flex items-center gap-4 px-2 py-2 mb-1 mx-2 rounded-lg cursor-pointer
          transition-all duration-200 ease-in-out
          hover:bg-gray-100 text-gray-600 hover:text-gray-900
          ${isActive ? 'bg-blue-50 text-[#0052CC]' : ''}
        `}
      >
        <div className="flex items-center justify-center w-8 h-8">
          <Icon size={18} />
        </div>
        {isSidebarVisible && (
          <span className="text-sm font-medium break-words leading-tight">
            {label}
          </span>
        )}
      </div>
    );
  }

  return (
    <Link to={path}>
      <div className={`
        flex items-center gap-4 px-2 py-2 mb-1 mx-2 rounded-lg cursor-pointer
        transition-all duration-200 ease-in-out
        ${isActive 
          ? 'bg-blue-50 text-[#0052CC]' 
          : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'}
      `}>
        <div className="flex items-center justify-center w-8 h-8">
          <Icon size={18} />
        </div>
        {isSidebarVisible && (
          <span className="text-sm font-medium break-words leading-tight">
            {label}
          </span>
        )}
      </div>
    </Link>
  );
};

const Sidebar = ({ isSidebarVisible, setIsSidebarVisible }) => {
  const { pathname } = useLocation();
  const { activeUserData, setActiveUserData } = useContext(AppContext);
  const { taggedCount, freshCount } = useAmount();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { totalUnreadChats, setTotalUnreadChats } = useContext(AppContext);

  const userPosition = activeUserData?.user_position != null ? String(activeUserData.user_position) : undefined;
  const teamType = activeUserData?.team_type;

  // Get agent ID from activeUserData
  const agentId = activeUserData?.user_id ? Number((activeUserData.user_id || '').replace(/\D/g, '')) : null;

  // API base URL
  const baseURL = import.meta.env?.VITE_BACKEND_BASE_URL || 'https://hrm.twmresearchalert.com/';
  const api = axios.create({
    baseURL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000
  });

  // Fetch unread counts and update context
  const fetchTotalUnreadChats = useCallback(async () => {
    // For agent CRM (Retention / Sales & Retention) we must have an agentId
    const isAgentCRM = teamType === 'Retention' || teamType === 'Sales & Retention';
    if (isAgentCRM && !agentId) return;

    try {
      const response = await api.get('/getUnreadCounts.php', {
        // In agent CRM pass agent_id, in admin CRM (and others) call without params
        params: isAgentCRM && agentId ? { agent_id: agentId } : undefined
      });

      if (response.data.status === 'success') {
        const newTotal = response.data.total_customers_with_unread || 0;
        setTotalUnreadChats(newTotal);
      }
    } catch (err) {
      console.error('Failed to fetch total unread chats:', err);
    }
  }, [agentId, api, setTotalUnreadChats, teamType]);

  // Periodic refresh of total unread chats
  useEffect(() => {
    const isAgentCRM = teamType === 'Retention' || teamType === 'Sales & Retention';

    // For agent CRM ensure we have agentId, for admin CRM we can proceed without it
    if (isAgentCRM && !agentId) return;

    // Fetch immediately
    fetchTotalUnreadChats();

    // Then poll every 10 seconds
    const interval = setInterval(() => {
      fetchTotalUnreadChats();
    }, 10000);

    return () => clearInterval(interval);
  }, [agentId, fetchTotalUnreadChats, teamType]);

  const navigationConfig = {
    admin: [
      { path: '/', label: 'Dashboard', icon: Home },
      // { 
      //   path: '/whatsapp',
      //   label: 'WhatsApp', 
      //   icon: MessageCircle
      // },
      { 
        label: 'Users', 
        icon: Users,
        subItems: [
          { 
            path: '/partialLeads', 
            label: 'Partial Leads',
            icon: UserRound
          },
          {
            path: '/convertedLeads',
            label: 'Partially Converted',
            icon: UserRound
          },
          { path: '/AssociateClientAgent', label: 'Trading Clients', icon: Users },
          { path: '/convertedClients', label: 'Converted Clients', icon: Users }
        ]
      },
      // { path: '/marketingContacts', label: 'Marketing Contacts', icon: BarChart2 },
      // { path: '/Contacts', label: 'Contact Leads', icon: NotebookTabs },
      { 
        label: 'Campaigns', 
        icon: Library,
        subItems: [
          { 
            path: '/leadList', 
            label: 'Leads List',
            icon: ClipboardList
          },
          {
            path: '/campaignList',
            label: 'Manage Campaigns',
            icon: BarChart2
          },
          {
            path: '/dispositionList',
            label: 'Disposition List',
            icon: NotebookTabs
          }
        ]
      },
      // { path: '/DailerAdmin', label: 'Phone IVR', icon: Phone },
      // { path: '/ace', label: 'Acfone', icon: Phone },
      { path: '/ManageEmp', label: 'Employee Management', icon: UserRound },
      { path: '/adminChat', label: 'Admin Chat', icon: MessageCircle },
      { path: '/transaction', label: 'Transactions', icon: ArrowLeftRight },
      { path: '/breaks', label: 'Breaks', icon: Clock10 },
      { path: '/at' , label : 'Attendance' , icon : FileClock},
      { path: '/adfollowups' , label : 'Followups' , icon : Bell},
      
      // { path: '/pcs', label: 'Paid clients', icon: Crown },
      { 
        label: 'Reports', 
        icon: ChartArea,
        subItems: [
          { 
            path: '/campaignConversion', 
            label: 'Campaign Conversion',
            icon: BarChart
          },
          {
            path: '/campaignFlow',
            label: 'Campaign Flow',
            icon: BarChart
          },
          {
            path: '/transactionReport',
            label: 'Transaction Report',
            icon: BarChart
          },
          {
            path: '/acefoneCallDetail',
            label: 'Acefone Call Detail',
            icon: Phone
          }
        ]
      },
      // { 
      //   label: 'Trade Edge', 
      //   icon: AlignHorizontalDistributeCenter,
      //   subItems: [
      //     { 
      //       path: '/assignTrade', 
      //       label: 'Assign Trade',
      //       icon: AlignHorizontalDistributeCenter
      //     },
      //     {
      //       path: '/campaignFlow',
      //       label: 'Campaign Flow',
      //       icon: AlignHorizontalDistributeCenter
      //     }
      //   ]
      // }
    ],
    sales: [
      { path: '/salesDashhboard', label: 'Sales Dashboard', icon: LayoutDashboard },
      //{ path: '/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      { path: '/tagLead', label: 'Tagging', icon: ArrowLeftRight },
      { path: '/tagFresh', label: `Fresh Leads ( ${freshCount} )`, icon: Tag },
      { path: '/followups', label: `Disposed ( ${taggedCount} )`, icon: ClipboardList },
      //{path: '/AgentTradingClients', label: 'Trading Clients', icon: Users },
      { path: '/agentFollowups', label: 'Followups', icon: Bell },
      { path: '/myConvertedLeads', label: 'Partially Converted', icon: CheckCircle2 },
      { path: '/agentConvertedClients', label: 'Converted Clients', icon: Users },
      //{ path: '/paid', label: `Paid Clients`, icon: HeartHandshake },
      //{ path: '/ninja', label: `Ninja`, icon: Phone },
      //{ path: '/aceNinja', label: 'Ace Ninja', icon: Phone },
      //{ path: '/nseChart', label: 'NSE Chart', icon: ChartArea },
      { path: '/sendMail', label: 'Send Product', icon: Send },
      
    ],
    manager: [
      { path: '/', label: 'Dashboard', icon: Home },
      // { path: '/marketingContacts', label: 'Marketing Contacts', icon: BarChart2 },
      // { path: '/Contacts', label: 'Contact Leads', icon: NotebookTabs },
      { path: '/marketingContacts', label: 'Super Leads', icon: BarChart2 },
      { path: '/transaction', label: 'Transactions', icon: ArrowLeftRight },
      { path: '/breaks', label: 'Breaks', icon: Clock10 },
      { path: '/adfollowups' , label : 'Followups' , icon : Bell},
      // { path: '/pcs', label: 'Paid clients', icon: Crown },
    ],
    retention: [
      { path: '/salesDashhboard', label: 'Retention Dashboard', icon: LayoutDashboard },
      //{ path: '/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      {path: '/AgentTradingClients', label: 'Trading Clients', icon: Users },
      { path: '/followups', label: `Disposed ( ${taggedCount} )`, icon: ClipboardList },
      { path: '/myConvertedLeads', label: 'Partially Converted', icon: CheckCircle2 },
      { path: '/agentConvertedClients', label: 'Converted Clients', icon: Users },
      { path: '/sendMail', label: 'Send Product', icon: Send },
      { path: '/agentChat', label: 'Agent Chat', icon: MessageCircle },
      //{ path: '/tagLead', label: 'Tagging', icon: ArrowLeftRight },
      //{ path: '/tagFresh', label: `Fresh Leads ( ${freshCount} )`, icon: Tag },
      //{ path: '/agentFollowups', label: 'Followups', icon: Bell },
      // { path: '/pcs', label: 'Paid clients', icon: Crown }
    ],
    salesAndRetention: [
      { path: '/salesDashhboard', label: 'Sales & Retention Dashboard', icon: LayoutDashboard },
      //{ path: '/whatsapp', label: 'WhatsApp', icon: MessageCircle },
      { path: '/tagLead', label: 'Tagging', icon: ArrowLeftRight },
      { path: '/tagFresh', label: `Fresh Leads ( ${freshCount} )`, icon: Tag },
      { path: '/followups', label: `Disposed ( ${taggedCount} )`, icon: ClipboardList },
      {path: '/AgentTradingClients', label: 'Trading Clients', icon: Users },
      { path: '/agentFollowups', label: 'Followups', icon: Bell },
      { path: '/myConvertedLeads', label: 'Partially Converted', icon: CheckCircle2 },
      { path: '/agentConvertedClients', label: 'Converted Clients', icon: Users },
      { path: '/sendMail', label: 'Send Product', icon: Send },
      { path: '/agentChat', label: 'Agent Chat', icon: MessageCircle },
    ]
  };

  const navItems = 
    userPosition === "1" ? navigationConfig.admin : 
    userPosition === "2" ? navigationConfig.manager : 
    teamType === "Sales & Retention" ? navigationConfig.salesAndRetention :
    teamType === "Retention" ? navigationConfig.retention :
    navigationConfig.sales;

  const handleLogout = async () => {
    if (isLoggingOut) return; 
    setIsLoggingOut(true);

    // Clear local storage and update UI state
    secureLocalStorage.clear("data");
    setActiveUserData(null);

    // Navigate to login page
    navigate("/login");

    // Perform logout request
    try {
      const lsData = secureLocalStorage.getItem("data");
      if (lsData && lsData.session_id && lsData.access_token) {
        await axiosInstance(
          `/session/logout?session=${lsData.session_id}`,
          "DELETE",
          {},
          lsData.access_token
        );
      }
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <aside className={`
      fixed left-0 top-0 h-screen bg-white border-r border-gray-200
      transition-all duration-300 ease-in-out z-20
      ${isSidebarVisible ? 'w-[220px]' : 'w-18'}
    `}>
      {/* Header */}
      <div className="flex items-center justify-between p-2 h-12 border-b border-gray-200">
        {isSidebarVisible && (
          <div className="flex items-center gap-3">
            <img src={logo1} alt="" className="w-[160px] pl-5" />
          </div>
        )}
        <button 
          onClick={() => setIsSidebarVisible(!isSidebarVisible)}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        >
          {!isSidebarVisible ? <Menu size={18} className='ml-4' /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Menu Items */}
      <div className="py-2 h-[calc(100vh-7rem)] overflow-y-auto">
        {navItems.map((item) => (
          <MenuItem 
            key={item.path || item.label}
            {...item}
            label={
              item.path === '/agentChat' ? `Agent Chat ( ${totalUnreadChats} )` : 
              item.path === '/adminChat' ? `Admin Chat ( ${totalUnreadChats} )` : 
              item.label
            }
            pathname={pathname}
            isSidebarVisible={isSidebarVisible}
            isActive={pathname === item.path}
          />
        ))}
      </div>

      {/* Logout Section */}
      <div className='p-4 border-t border-gray-200'>
        <button 
          className='flex items-center gap-2 w-full text-gray-700 hover:bg-gray-100 rounded-lg p-2 transition-colors' 
          onClick={handleLogout} 
          disabled={isLoggingOut}
        >
          <LogOut size={18} />
          {isSidebarVisible && <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
