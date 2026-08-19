// App.jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider , AppContext} from "./context/AppContext";
import { AmountProvider } from "./context/AmountContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Sidebar from "@components/common/Sidebar"; 
import Header from "@components/common/Header"; 
import React, { useState, useContext } from "react";
import FloatingPhone from "../src/components/common/FloatingPhone";
import { DialerProvider } from '@context/DialerContext';

// Page imports
import LoginPage from "@pages/LoginPage";
import Dashboard from "@pages/Dashboard";

//import MarketingContacts from "@components/AssignLeads/MarketingContactsComponent";
import MarketingContacts from "@components/AssignLeads/NewMarketingContacts";
import ManageEmp from "@components/EmployeeManagement/ManageEmp";
import TagLead from "@components/LeadTagging/TagLead";
import SalesDashboard from "@components/Dashboards/SalesDashboard";
import Contacts from "@components/Whatapp/Contacts";
import Tagwhatsapp from "@components/Whatapp/Tagwhatsapp";
import Followup from "@components/LeadTagging/Followup";
import Todayfresh from "@components/LeadTagging/Todayfresh";
import ContactLeads from "@components/AssignLeads/ContactLeads";
import NseChart from "@components/common/NseChart.jsx";
import Paidclients from "@components/LeadTagging/Paidclients";
import Sendmail from "@components/Mails/Sendmail";
import AllTransactions from "@components/Transactions/AllTransactions";
import Breaks from "@components/Breaks/Breaks";
import AdminAttendanceTable from "@components/Attendance/AttendanceAdmin";
import PaidClients from "@components/Transactions/PaidClients";
import UpdateModal from "@components/AssignLeads/UpdateModal";
import AdminFollowups from "@components/Followups/AdminFollowups";
import AdminDailerHome from "@components/Dailer/AdminDailerHome";
import NinjaComponent from "@components/Ninja/NinjaComponent";
import AgentFollowups from "@components/Followups/AgentFollowups";
import TransactionConversionReport from "../src/components/Reports/CampaignConvertion.jsx";
import CampaignFlow from "@components/Reports/CampaignFlow";
import LeadList from "@components/Campaign/LeadList";
import ViewLeadList from "@components/Campaign/ViewLeadList";
import DispositionLists from "@components/Status/DispositionLists";
import CampaignList from "@components/Campaign/CampaignList";
import ViewCampaignList from "@components/Campaign/ViewCampaignList";
import AcefoneCreds from "./components/Acefone/AcefoneCreds.jsx";
import AceNinja from "./components/Ninja/AceNinja.jsx";
import AssignTrade from "./components/TradeEdge/AssignTrade.jsx";
import TransactionReport from "./components/Reports/TransactionReport.jsx";
import AcefoneCallDetail from "./components/Reports/AcefoneCallDetail.jsx";
import AssociateClientAgent from "./components/Association_client/association_client.jsx";
import client_agent from "./components/Association_client/client_agent.jsx";
import ConvertedClients from "./components/Association_client/ConvertedClients.jsx";
import ConvertedClientsAgent from "./components/Association_client/ConvertedClientsAgent.jsx";
import PartialLeads from "./components/PartialLeads/PartialLeads.jsx";
import ConvertedLeads from "./components/Converted/ConvertedLeads.jsx";
import UsersConvertedLeads from "./components/userSpecificConvertedLeads/usersConvertedLeads.jsx";
import WhatsAppPage from "./pages/WhatsAppPage";
import AppAgentChatComponent from "./components/common/AppAgentChatComponent.jsx";
import AdminChat from "./components/common/AdminChat.jsx";


const Layout = ({ children }) => {
  const [isSidebarVisible, setIsSidebarVisible] = useState(
    window.innerWidth >= 1024 
  );
  const { activeUserData } = useContext(AppContext);

  // Handle window resize
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024 && isSidebarVisible) {
        setIsSidebarVisible(false);
      } else if (window.innerWidth >= 1024 && !isSidebarVisible) {
        setIsSidebarVisible(true);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isSidebarVisible]);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar
        isSidebarVisible={isSidebarVisible}
        setIsSidebarVisible={setIsSidebarVisible}
      />
      <div className={`
        flex-1 transition-all duration-300 ease-in-out
        w-full
        ${isSidebarVisible 
          ? 'lg:ml-[220px] ml-0' 
          : 'lg:ml-16 ml-0'}
      `}>
        <div className="fixed top-0 right-0 left-0 z-10 border-gray-200 h-14 lg:h-16">
          <Header />
        </div>
        <main className="pt-14 lg:pt-16 p-2 md:p-4 lg:p-2">
          {children}
        </main>
        {activeUserData?.user_position === '3' && <FloatingPhone />}
      </div>
    </div>
  );
};

// Wrapper to inject agentId from activeUserData into the chat component
const AgentChatPage = () => {
  const { activeUserData } = useContext(AppContext);
  const agentId = Number((activeUserData?.user_id || '').replace(/\D/g, '')) || undefined;
  const limit = 30;
  const [page, setPage] = useState(1);

  if (!agentId) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-700">
        Agent details not available. Please re-login.
      </div>
    );
  }

  return (
    <AppAgentChatComponent 
      agentId={agentId} 
      //className="h-[680px] max-w-7xl "
      page={page}
      limit={limit}
      onPageChange={setPage}
    />
  );
};

// Wrapper for Admin Chat component
const AdminChatPage = () => {
  const [page, setPage] = useState(1);
  const limit = 30;

  return (
    <AdminChat 
      page={page}
      limit={limit}
      onPageChange={setPage}
      //className="h-[680px] max-w-7xl"
    />
  );
};

// Route configuration
const routes = [
  {
    path: "/login",
    element: LoginPage,
    protected: false
  },
  {
    path: "/",
    element: Dashboard,
    protected: true,
    key: "dashboard-page",
    role: "admin"
  },
  {
    path: "/marketingContacts",
    element: MarketingContacts,
    protected: true,
    key: "leadassign-page",
    role: "admin"
  },
  {
    path: "/updateLead",
    element: UpdateModal,
    protected: true,
    key: "updatelead-page",
    role: "admin"
  },
  {
    path: "/Contacts",
    element: ContactLeads,
    protected: true,
    key: "Contacts-page",
    role: "admin"
  },
  {
    path: "/ManageEmp",
    element: ManageEmp,
    protected: true,
    key: "ManageEmp-page",
    role: "admin"
  },
  {
    path: "/tagLead",
    element: TagLead,
    protected: true,
    key: "tagLead-page",
    role: "sales"
  },
  {
    path: "/salesDashhboard",
    element: SalesDashboard,
    protected: true,
    key: "salesDashboard-page",
    role: "sales"
  },
  {
    path: "/whatsappLeads",
    element: Contacts,
    protected: true,
    key: "contacts-page",
    role: "admin"
  },
  {
    path: "/tagWhatsappLead",
    element: Tagwhatsapp,
    protected: true,
    key: "whatsapp-page",
    role: "sales"
  },
  {
    path: "/followups",
    element: Followup,
    protected: true,
    key: "Followup-page",
    role: "sales"
  },
  {
    path: "/tagFresh",
    element: Todayfresh,
    protected: true,
    key: "fresh-page",
    role: "sales"
  },
  {
    path: "/paid",
    element: Paidclients,
    protected: true,
    key: "paid-page",
    role: "sales"
  },
  {
    path: "/nseChart",
    element: NseChart,
    protected: true,
    key: "nse-page",
    role: "sales"
  },
  {
    path: "/sendMail",
    element: Sendmail,
    protected: true,
    key: "mail-page",
    role: "sales"
  },
  {
    path: "/transaction",
    element: AllTransactions,
    protected: true,
    key: "transaction-page",
    role: "admin"
  },
  {
    path: "/breaks",
    element: Breaks,
    protected: true,
    key: "breaks-page",
    role: "admin"
  },
  {
    path: "/at",
    element: AdminAttendanceTable,
    protected: true,
    key: "at-page",
    role: "admin"
  },
  {
    path: "/pcs",
    element: PaidClients,
    protected: true,
    key: "at-page",
    role: "admin"
  },
  {
    path: "/adfollowups",
    element: AdminFollowups,
    protected: true,
    key: "at-page",
    role: "admin"
  },
    {
      path: "/DailerAdmin",
      element: AdminDailerHome,
      protected: true,
      key: "at-page",
      role: "admin"
    },
    {
      path: "/ninja",
      element: NinjaComponent,
      protected: true,
      key: "ninja-page",
      role: "sales"
    },
    {
      path: "/agentFollowups",
      element: AgentFollowups,
      protected: true,
      key: "agentFollowups-page",
    },
    {
      path: "/campaignConversion",
      element: TransactionConversionReport,
      protected: true,
      key: "campaignConversion-page",
    },
    {
      path: "/campaignFlow",
      element: CampaignFlow,
      protected: true,
      key: "campaignFlow-page",
    },
    {
      path: "/leadList",
      element: LeadList,
      protected: true,
      key: "leadList-page",
    },
    {
      path: "/vLeadList",
      element: ViewLeadList,
      protected: true,
      key: "viewLeadList-page",
    },
    {
      path: "/dispositionList",
      element: DispositionLists,
      protected: true,
      key: "dispositionLists-page",
    },
    {
      path: "/campaignList",
      element: CampaignList,
      protected: true,
      key: "campaignList-page",
    },
    {
      path: "/vCampaignList",
      element: ViewCampaignList,
      protected: true,
      key: "viewCampaignList-page",
    },
    {
      path: "/ace",
      element: AcefoneCreds,
      protected: true,
      key: "Acefone-page",
    },
    {
      path: "/aceNinja",
      element: AceNinja,
      protected: true,
      key: "Acefone-Ninja",
    },
    {
      path: "/assignTrade",
      element: AssignTrade,
      protected: true,
      key: "assignTrade-page",
    },
    {
      path: "/transactionReport",
      element: TransactionReport,
      protected: true,
      key: "transactionReport-page",
    },
    {
      path: "/acefoneCallDetail",
      element: AcefoneCallDetail,
      protected: true,
      key: "acefoneCallDetail-page",
    },
    {
      path: "/AssociateClientAgent",
      element: AssociateClientAgent,
      protected:true,
      key:"AssociateClient-Agent"
    },
    {
      path: "/convertedClients",
      element: ConvertedClients,
      protected:true,
      key:"Converted-Clients",
      role: "admin"
    },
    {
      path: "/agentConvertedClients",
      element: ConvertedClientsAgent,
      protected:true,
      key:"Converted-Clients-Agent"
    },
    {
      path: "/AgentTradingClients",
      element: client_agent,
      protected:true,
      key:"Client-Agent"
    },
    {
      path: "/partialLeads",
      element: PartialLeads,
      protected: true,
      key: "partialLeads-page",
      role: "admin"
    },
    {
      path: "/convertedLeads",
      element: ConvertedLeads,
      protected: true,
      key: "convertedLeads-page",
      role: "admin"
    },
    {
      path: "/myConvertedLeads",
      element: UsersConvertedLeads,
      protected: true,
      key: "myConvertedLeads-page",
      role: "sales"
    },
    {
      path: "/whatsapp",
      element: WhatsAppPage,
      protected: true,
      key: "whatsapp-page"
    },
    {
      path: "/agentChat",
      element: AgentChatPage,
      protected: true,
      key: "agentChat-page",
    },
    {
      path: "/adminChat",
      element: AdminChatPage,
      protected: true,
      key: "adminChat-page",
      role: "admin"
    }
];

const AppContent = () => {

  const renderRoute = (route) => {
    const Component = route.element;
    
    if (!route.protected) {
      return <Route key={route.path} path={route.path} element={<Component />} />;
    }

    // WhatsApp route doesn't use Layout wrapper (has its own full-screen layout)
    const useLayout = route.path !== '/whatsapp';

    return (
      <Route
        key={route.path}
        path={route.path}
        element={
          <ProtectedRoute
            element={
              useLayout ? (
                <Layout>
                  <Component />
                </Layout>
              ) : (
                <Component />
              )
            }
            key={route.key}
            role={route.role}
          />
        }
      />
    );
  };

  return (
    <AmountProvider>
      <ToastContainer 
        autoClose={1000}
        position="top-right"
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        className="z-50"
      />
      <DialerProvider>
        <BrowserRouter>
          <Routes>
            {routes.map(renderRoute)}
          </Routes>
        </BrowserRouter>
      </DialerProvider>
    </AmountProvider>
  );
};

const App = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;