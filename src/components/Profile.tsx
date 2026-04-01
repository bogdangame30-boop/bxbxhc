import React, { useState, useEffect, useRef } from 'react';
import { Camera, Edit2, Check, User, X, LogOut, Trophy, Smile, Coins, Loader2 } from 'lucide-react';
import { localDb } from '../lib/localDb';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../lib/cropImage';
import { useGame } from '../context/GameContext';
import { motion, AnimatePresence } from 'motion/react';
import GreenBall from './GreenBall';

export default function Profile() {
  const { currency } = useGame();
  const [nickname, setNickname] = useState('PLAYER');
  const [isEditing, setIsEditing] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const currentUser = localDb.getCurrentUser();

  // Avatar and Cropping state
  const [avatar, setAvatar] = useState<string | null>(null);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setNickname(currentUser.displayName || currentUser.username || 'PLAYER');
      setAvatar(currentUser.avatarUrl || null);
    }
  }, [currentUser?.uid]);

  const handleLogout = () => {
    localDb.logout();
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleSaveNickname = async () => {
    const newName = nickname.trim() === '' ? 'PLAYER' : nickname.trim().toUpperCase();
    setNickname(newName);
    setIsEditing(false);

    if (currentUser) {
      await localDb.updateDoc('users', currentUser.uid, {
        displayName: newName
      });
    }
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const imageDataUrl = await readFile(file);
      setImageToCrop(imageDataUrl);
      e.target.value = ''; // reset input
    }
  };

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result as string), false);
      reader.readAsDataURL(file);
    });
  };

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const handleCropSave = async () => {
    try {
      if (imageToCrop && croppedAreaPixels && currentUser) {
        setIsUploadingAvatar(true);
        const croppedImageBase64 = await getCroppedImg(imageToCrop, croppedAreaPixels);
        
        setAvatar(croppedImageBase64);
        setImageToCrop(null);
        
        await localDb.updateDoc('users', currentUser.uid, {
          avatarUrl: croppedImageBase64
        });
      }
    } catch (e) {
      console.error('Error saving avatar:', e);
      alert('Ошибка при сохранении аватара.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    <div className="pt-2 pb-32 flex flex-col gap-6 max-w-md mx-auto p-4">
      {/* Avatar & Info */}
      <div className="flex flex-col items-center mt-2">
        <div className="relative group">
          <div className="w-40 h-40 rounded-full bg-[#1c1c1e] flex items-center justify-center border-[3px] border-[#C4F000] p-1 shadow-[0_0_30px_rgba(196,240,0,0.15)] overflow-hidden">
            <div className="w-full h-full rounded-full overflow-hidden bg-[#2c2c2e] flex items-center justify-center">
              {isUploadingAvatar ? (
                <Loader2 size={40} className="text-[#C4F000] animate-spin" />
              ) : avatar ? (
                <img src={avatar} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User size={64} className="text-gray-500" strokeWidth={1.5} />
              )}
            </div>
          </div>
          <label className="absolute bottom-1 right-1 w-10 h-10 bg-[#C4F000] rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform z-20">
            <Camera size={20} className="text-black" />
            <input type="file" className="hidden" accept="image/*" onChange={onFileChange} />
          </label>
        </div>
        
        <div className="mt-6 bg-[#1c1c1e] px-5 py-2.5 rounded-full flex items-center gap-3 shadow-lg">
          <div className="w-2.5 h-2.5 bg-[#C4F000] rounded-full shadow-[0_0_8px_rgba(196,240,0,0.8)]"></div>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                onBlur={handleSaveNickname}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveNickname()}
                className="bg-transparent text-white font-bold text-sm tracking-widest uppercase outline-none w-24 border-b border-[#C4F000]"
                maxLength={12}
              />
              <button onClick={handleSaveNickname} className="text-[#C4F000] hover:text-white transition-colors">
                <Check size={14} strokeWidth={3} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setIsEditing(true)}>
              <span className="text-white font-bold text-sm tracking-widest uppercase group-hover:text-[#C4F000] transition-colors">{nickname}</span>
              <Edit2 size={14} className="text-gray-400 group-hover:text-[#C4F000] transition-colors" />
            </div>
          )}
        </div>
      </div>

      {/* Balance Display */}
      <motion.div 
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsShopOpen(true)}
        className="bg-[#1c1c1e] rounded-[24px] p-6 flex justify-between items-center shadow-lg border border-white/5 cursor-pointer hover:bg-[#2c2c2e] transition-colors"
      >
        <div>
          <h3 className="text-white font-bold text-xl">Баланс</h3>
          <p className="text-gray-400 text-sm mt-1">Нажмите, чтобы пополнить</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-[#C4F000] font-bold text-3xl">
            {currency}
          </div>
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <span className="text-white text-xl leading-none font-light mb-0.5">+</span>
          </div>
        </div>
      </motion.div>

      {/* Card 1: Так держать! */}
      <div className="bg-[#1c1c1e] rounded-[32px] p-8 flex justify-between items-center shadow-lg border border-white/5 relative overflow-hidden">
        <div className="z-10">
          <h3 className="text-white font-bold text-2xl mb-2">Так держать!</h3>
          <p className="text-gray-400 text-sm mb-6">Вы с нами 1-й день!</p>
          <div className="flex gap-2">
            <div className="w-4 h-4 rounded-full bg-[#C4F000] flex items-center justify-center">
              <Check size={10} className="text-black" strokeWidth={4} />
            </div>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-4 h-4 rounded-full bg-[#3a3a3c]"></div>
            ))}
          </div>
        </div>
        <div className="z-10">
          <Trophy size={80} className="text-[#C4F000]" strokeWidth={1.5} />
        </div>
      </div>

      <button 
        onClick={handleLogout}
        className="mt-4 w-full py-4 bg-[#1c1c1e] text-red-500 rounded-full font-bold flex items-center justify-center gap-2 border border-red-500/20 hover:bg-red-500/10 transition-colors"
      >
        <LogOut size={20} />
        Выйти из аккаунта
      </button>

      {/* Cropper Modal */}
      {imageToCrop && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="relative flex-1">
            <Cropper
              image={imageToCrop}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          </div>
          <div className="p-6 bg-[#1c1c1e] flex justify-between items-center pb-12 border-t border-white/10">
            <button onClick={() => setImageToCrop(null)} className="text-gray-400 hover:text-white flex items-center gap-2">
              <X size={20} />
              Отмена
            </button>
            <button onClick={handleCropSave} className="bg-[#C4F000] text-black px-6 py-2.5 rounded-full font-bold shadow-[0_0_15px_rgba(196,240,0,0.3)]">
              Готово
            </button>
          </div>
        </div>
      )}

      {/* Shop Panel */}
      <AnimatePresence>
        {isShopOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsShopOpen(false)}
              className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#1c1c1e] rounded-t-[32px] p-6 z-[101] border-t border-white/10 pb-10"
            >
              <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-6" />
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Магазин монет</h2>
                <div className="bg-black/40 px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-white/5">
                  <GreenBall />
                  <span className="text-white font-bold text-sm ml-1">{currency}</span>
                </div>
              </div>
              
              <div className="space-y-3">
                {[
                  { coins: 100, price: 50, bonus: 0, popular: false },
                  { coins: 500, price: 200, bonus: 50, popular: false },
                  { coins: 1500, price: 500, bonus: 250, popular: true },
                  { coins: 5000, price: 1500, bonus: 1000, popular: false },
                ].map((pkg, i) => (
                  <div key={i} className={`relative bg-[#2c2c2e] rounded-2xl p-4 flex items-center justify-between border ${pkg.popular ? 'border-[#C4F000]' : 'border-white/5'}`}>
                    {pkg.popular && (
                      <div className="absolute -top-3 left-4 bg-[#C4F000] text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-[0_0_10px_rgba(196,240,0,0.5)]">
                        Хит продаж
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-black/30 flex items-center justify-center shrink-0">
                        <Coins size={20} className="text-[#C4F000]" />
                      </div>
                      <div>
                        <div className="text-white font-bold text-lg leading-none mb-1">{pkg.coins} <span className="text-sm text-gray-400 font-normal">монет</span></div>
                        {pkg.bonus > 0 ? (
                          <div className="text-[#C4F000] text-xs font-medium">+ {pkg.bonus} бонусом</div>
                        ) : (
                          <div className="text-gray-500 text-xs">Стартовый набор</div>
                        )}
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        alert(`Покупка ${pkg.coins} монет за ${pkg.price} ₽`);
                      }}
                      className={`px-4 py-2 rounded-xl font-bold transition-colors shrink-0 ${pkg.popular ? 'bg-[#C4F000] text-black hover:bg-[#a3c900]' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                      {pkg.price} ₽
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
