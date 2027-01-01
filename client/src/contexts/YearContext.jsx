import { createContext, useContext, useState } from 'react';

const YearContext = createContext();

export function YearProvider({ children }) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);

  return (
    <YearContext.Provider value={{ selectedYear, setSelectedYear, currentYear }}>
      {children}
    </YearContext.Provider>
  );
}

export function useYear() {
  return useContext(YearContext);
}
