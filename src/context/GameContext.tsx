import React, { createContext, useContext, useState, useEffect } from 'react';

interface GameContextType {
  currency: number;
  isPremium: boolean;
  addCurrency: (amount: number) => void;
  setPremium: (status: boolean) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrency] = useState(0); // Initial currency set to 0
  const [isPremium, setIsPremium] = useState(true); // Initial premium status

  const addCurrency = (amount: number) => setCurrency(prev => prev + amount);
  const setPremium = (status: boolean) => setIsPremium(status);

  return (
    <GameContext.Provider value={{ currency, isPremium, addCurrency, setPremium }}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }
  return context;
};
