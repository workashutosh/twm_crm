import React, { useState } from "react";

export const AppContext = React.createContext();


export const AppProvider = ({ children }) => {
  // active user data getting from the api call
  const [activeUserData, setActiveUserData] = useState(null);

  // filters selected data on the main page
  const [filtersSelectedData, setFiltersSelectedData] = useState({});

  // dropdown values
  const [dropDownValues, setDropDownValues] = useState({});

  // total unread chats
  const [totalUnreadChats, setTotalUnreadChats] = useState(0);

  // values to pass in the context
  const values = {
    activeUserData,
    setActiveUserData,

    filtersSelectedData,
    setFiltersSelectedData,

    dropDownValues,
    setDropDownValues,

    totalUnreadChats,
    setTotalUnreadChats,

  };

  return <AppContext.Provider value={values}>{children}</AppContext.Provider>;
};
