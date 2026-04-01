import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Crown, X } from 'lucide-react';

export default function PremiumBanner({ onClose }: { onClose: () => void }) {
  const [timeLeft, setTimeLeft] = useState(3 * 24 * 60 * 60); // 3 days in seconds

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const days = Math.floor(seconds / (24 * 60 * 60));
    const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));
    return `${days}д ${hours}ч`;
  };

  return (
    <motion.div 
      className="relative bg-[#1c1c1e]/90 backdrop-blur-xl border border-[#C4F000]/30 rounded-2xl p-3 shadow-xl w-full max-w-[340px] flex items-center justify-between mb-6"
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      <button onClick={onClose} className="absolute -top-2 -right-2 bg-black rounded-full p-1 text-gray-400 hover:text-white">
        <X size={14} />
      </button>
      <div className="flex items-center gap-3">
        <div className="bg-[#C4F000]/20 p-2 rounded-xl text-[#C4F000]">
          <Crown size={20} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Purchase premium</h3>
          <p className="text-xs text-gray-400">
            <span className="line-through text-gray-600 mr-1">99₽</span>
            <span className="text-[#C4F000] font-bold">59₽</span> / мес
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-[10px] text-gray-500 uppercase font-bold">Осталось</p>
        <p className="text-xs font-bold text-white">{formatTime(timeLeft)}</p>
      </div>
    </motion.div>
  );
}
