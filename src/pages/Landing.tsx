import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Keyboard, ArrowRight } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState('');

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (meetingCode.trim()) {
      navigate(`/meeting/${meetingCode.trim()}`);
    }
  };

  const handleNewMeeting = () => {
    const newCode = Math.random().toString(36).substring(2, 11);
    navigate(`/meeting/${newCode}`);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col font-sans overflow-hidden relative">
      {/* Floating Header Island */}
      <header className="absolute top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-5xl flex items-center justify-between px-4 py-3 bg-neutral-900/80 backdrop-blur-2xl border border-white/10 rounded-full shadow-2xl z-50">
        <div className="flex items-center gap-3 pl-2">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Video className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">FLUVIO</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="text-sm font-medium text-neutral-300 hover:text-white transition-colors px-4 py-2 rounded-full hover:bg-white/10">
            Войти
          </button>
          <button className="text-sm font-medium bg-white text-black px-5 py-2.5 rounded-full hover:bg-neutral-200 transition-colors shadow-lg">
            Регистрация
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto w-full mt-20">
        <div className="bg-blue-500/10 text-blue-400 px-5 py-2 rounded-full text-sm font-medium mb-8 border border-blue-500/20 shadow-inner">
          Новая версия 2.0
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 leading-tight">
          Видеовстречи.<br />
          <span className="text-blue-500">Просто и быстро.</span>
        </h1>
        <p className="text-lg md:text-xl text-neutral-400 mb-12 max-w-2xl">
          Общайтесь, работайте и учитесь откуда угодно с FLUVIO. 
          Качественная видеосвязь для всех и на любом устройстве.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-md mx-auto">
          <button 
            onClick={handleNewMeeting}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-full font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 hover:scale-105 active:scale-95"
          >
            <Video className="w-5 h-5" />
            Новая встреча
          </button>
          
          <form onSubmit={handleJoin} className="w-full sm:w-auto flex-1 relative group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Keyboard className="w-5 h-5 text-neutral-500 group-focus-within:text-blue-500 transition-colors" />
            </div>
            <input
              type="text"
              value={meetingCode}
              onChange={(e) => setMeetingCode(e.target.value)}
              placeholder="Код встречи"
              className="w-full bg-neutral-900/50 border border-neutral-800 text-white rounded-full py-4 pl-12 pr-14 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-neutral-500 backdrop-blur-sm shadow-inner"
            />
            {meetingCode && (
              <button 
                type="submit"
                className="absolute inset-y-2 right-2 w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-full hover:bg-blue-500 transition-colors shadow-md"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
