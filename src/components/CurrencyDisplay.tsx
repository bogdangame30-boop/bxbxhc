import React from 'react';
import { useGame } from '../context/GameContext';

export default function CurrencyDisplay() {
  const { currency, isPremium } = useGame();

  return (
    <div className="p-4 bg-gray-800 text-white rounded-lg">
      <p>Currency: {currency}</p>
      <p>Premium: {isPremium ? 'Active' : 'Inactive'}</p>
    </div>
  );
}
