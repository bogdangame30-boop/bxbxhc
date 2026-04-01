import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { localDb } from './lib/localDb';
import { GameProvider } from './context/GameContext';
import Profile from './components/Profile';
import Home from './components/Home';
import BottomNav from './components/BottomNav';
import Auth from './components/Auth';
import Header from './components/Header';

function MainApp() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  useEffect(() => {
    const handleAuthChange = (currentUser: any) => {
      setUser(currentUser);
      setHasProfile(!!currentUser);
      setIsLoading(false);
    };

    localDb.on('authChange', handleAuthChange);
    
    // Initial check
    const currentUser = localDb.getCurrentUser();
    handleAuthChange(currentUser);

    return () => {
      localDb.off('authChange', handleAuthChange);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden selection:bg-[#C4F000] selection:text-black items-center justify-center">
        Загрузка...
      </div>
    );
  }

  if (!user) {
    return <Auth onAuthSuccess={() => {}} />;
  }

  const isChatOpen = activeTab === 'home' && selectedConversation !== null;
  const showHeader = !isChatOpen && activeTab !== 'profile';

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden selection:bg-[#C4F000] selection:text-black relative">
      {showHeader && <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} />}
      <div className={`flex-1 overflow-y-auto scrollbar-hide ${isChatOpen ? '' : (activeTab === 'profile' ? 'pb-28 pt-8' : 'pb-28 pt-20')}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeTab === 'home' && <Home selectedConversation={selectedConversation} setSelectedConversation={setSelectedConversation} searchQuery={searchQuery} setSearchQuery={setSearchQuery} />}
            {activeTab === 'profile' && <Profile />}
          </motion.div>
        </AnimatePresence>
      </div>
      {!isChatOpen && <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />}
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <MainApp />
    </GameProvider>
  );
}
