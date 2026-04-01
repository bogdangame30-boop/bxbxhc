import React from 'react';
import { Home, Search, ShoppingBag, User, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  const navItems = [
    { id: 'home', icon: Home, label: 'Главная' },
    { id: 'news', icon: Search, label: 'Поиск' },
    { id: 'profile', icon: User, label: 'Профиль' },
  ];

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-[340px] bg-[#1c1c1e]/90 backdrop-blur-xl border border-white/10 rounded-full p-1.5 flex justify-between items-center z-50 shadow-2xl h-16">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`relative flex flex-col items-center justify-center w-full h-full rounded-full transition-colors duration-300 z-10 ${
              isActive ? 'text-black' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="active-nav-pill"
                className="absolute inset-0 bg-[#C4F000] rounded-full -z-10 shadow-[0_0_15px_rgba(196,240,0,0.3)]"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <Icon size={20} strokeWidth={isActive ? 2.5 : 2} className="mb-0.5" />
            <span className={`text-[10px] font-bold ${isActive ? 'text-black' : 'opacity-70'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
