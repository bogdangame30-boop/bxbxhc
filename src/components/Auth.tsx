import React, { useState } from 'react';
import { motion } from 'motion/react';
import { localDb } from '../lib/localDb';

export default function Auth({ onAuthSuccess }: { onAuthSuccess: () => void }) {
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState<'boy' | 'girl' | ''>('');
  const [error, setError] = useState('');

  const handleLogin = () => {
    if (!username || !gender) {
      setError('Заполните все поля');
      return;
    }
    
    localDb.login(username, gender);
    onAuthSuccess();
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#0f0f0f] text-white p-6">
      <div className="w-full max-w-sm bg-[#1c1c1e] p-8 rounded-3xl">
        <h2 className="text-2xl font-bold mb-6">Регистрация</h2>
        <input 
          type="text" 
          placeholder="Юзернейм" 
          className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 mb-5 text-white outline-none"
          value={username}
          onChange={e => setUsername(e.target.value)}
        />
        <div className="flex gap-3 mb-5">
          <button 
            onClick={() => setGender('boy')}
            className={`flex-1 py-3 rounded-2xl border ${gender === 'boy' ? 'border-[#C4F000] bg-[#C4F000]/10' : 'border-white/10'}`}
          >
            👦 Мальчик
          </button>
          <button 
            onClick={() => setGender('girl')}
            className={`flex-1 py-3 rounded-2xl border ${gender === 'girl' ? 'border-[#C4F000] bg-[#C4F000]/10' : 'border-white/10'}`}
          >
            👧 Девочка
          </button>
        </div>
        {error && <p className="text-red-500 mb-4">{error}</p>}
        <button 
          onClick={handleLogin}
          className="w-full bg-[#C4F000] text-black font-bold py-4 rounded-2xl"
        >
          Войти
        </button>
      </div>
    </div>
  );
}
