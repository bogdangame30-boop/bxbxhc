import React, { useState, useEffect } from 'react';
import { Settings, Bell, Search, Coins, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useGame } from '../context/GameContext';
import GreenBall from './GreenBall';
import { localDb } from '../lib/localDb';

interface Notification {
  id: string;
  message: string;
  timestamp: any;
  read: boolean;
  userId: string;
}

export default function Header({ searchQuery, setSearchQuery }: { searchQuery: string, setSearchQuery: (q: string) => void }) {
  const { currency } = useGame();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const currentUser = localDb.getCurrentUser();

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = localDb.onSnapshot('notifications', (notifs) => {
      const myNotifs = notifs
        .filter(n => n.userId === currentUser.uid)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setNotifications(myNotifs);
      setUnreadCount(myNotifs.filter(n => !n.read).length);
    });

    return unsubscribe;
  }, [currentUser?.uid]);

  const markAsRead = async (id: string) => {
    await localDb.updateDoc('notifications', id, { read: true });
  };

  const markAllAsRead = async () => {
    const unreadNotifs = notifications.filter(n => !n.read);
    for (const notif of unreadNotifs) {
      await localDb.updateDoc('notifications', notif.id, { read: true });
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      <motion.div 
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between px-3 py-1.5 bg-[#1c1c1e]/90 backdrop-blur-xl border border-white/10 rounded-full shadow-2xl h-12 w-[95%] max-w-[400px]"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-black/40 rounded-full pl-1 pr-3 py-1 border border-white/5">
            <GreenBall />
            <span className="text-white font-bold text-sm ml-1">{currency}</span>
          </div>
        </div>

        <div className="flex items-center bg-black/40 rounded-full px-3 py-1.5 border border-white/5 mx-2 flex-1">
          <Search size={16} className="text-gray-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск..." 
            className="bg-transparent border-none outline-none text-sm text-white w-full ml-2 placeholder:text-gray-600" 
          />
        </div>

        <div className="flex items-center gap-1 relative">
          <button 
            onClick={() => setShowNotifications(true)}
            className="text-white hover:text-gray-300 transition-colors p-1.5 relative"
          >
            <Bell size={18} strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            )}
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {showNotifications && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNotifications(false)}
              className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#1c1c1e] rounded-t-[32px] p-6 z-[101] border-t border-white/10 pb-10 max-h-[80vh] flex flex-col"
            >
              <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-6 shrink-0" />
              <div className="flex justify-between items-center mb-6 shrink-0">
                <h2 className="text-2xl font-bold text-white">Уведомления</h2>
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-[#C4F000] text-sm font-medium">
                    Прочитать все
                  </button>
                )}
              </div>
              
              <div className="overflow-y-auto scrollbar-hide flex-1 space-y-3">
                {notifications.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">Нет новых уведомлений</div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      onClick={() => markAsRead(notif.id)}
                      className={`p-4 rounded-2xl border transition-colors cursor-pointer ${notif.read ? 'bg-[#2c2c2e] border-white/5' : 'bg-[#C4F000]/10 border-[#C4F000]/30'}`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`font-bold ${notif.read ? 'text-white' : 'text-[#C4F000]'}`}>
                          {notif.message}
                        </span>
                        <span className="text-xs text-gray-500">{formatTime(notif.timestamp)}</span>
                      </div>
                      {!notif.read && <div className="w-2 h-2 bg-[#C4F000] rounded-full mt-2"></div>}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
