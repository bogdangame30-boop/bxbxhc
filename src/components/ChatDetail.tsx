import React, { useEffect, useState, useRef } from 'react';
import { localDb } from '../lib/localDb';
import { ArrowUp, ChevronLeft, Paperclip, X, Check, CheckCheck, PlayCircle, User, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ChatDetail({ conversationId, onBack }: { conversationId: string, onBack: () => void }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<any>(null);
  const [mediaToSend, setMediaToSend] = useState<{ url: string, type: 'image' | 'video' | 'file', file: File }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{ url: string, type: 'image' | 'video' } | null>(null);
  const [longPressMessageId, setLongPressMessageId] = useState<string | null>(null);
  const [balance, setBalance] = useState(0);
  const [showReactionPanel, setShowReactionPanel] = useState<string | null>(null);
  const currentUser = localDb.getCurrentUser();

  const toggleMessageSelection = (messageId: string) => {
    const newSelected = new Set(selectedMessages);
    if (newSelected.has(messageId)) {
      newSelected.delete(messageId);
    } else {
      newSelected.add(messageId);
    }
    setSelectedMessages(newSelected);
    setIsSelectionMode(newSelected.size > 0);
  };

  const copySelectedMessages = () => {
    const text = messages
      .filter(m => selectedMessages.has(m.id))
      .map(m => m.text)
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(text);
    setSelectedMessages(new Set());
    setIsSelectionMode(false);
  };

  const deleteSelectedMessages = async () => {
    for (const id of selectedMessages) {
      await localDb.updateDoc('messages', id, { deleted: true });
    }
    setSelectedMessages(new Set());
    setIsSelectionMode(false);
  };

  const selectAllMessages = () => {
    setSelectedMessages(new Set(messages.map(m => m.id)));
    setIsSelectionMode(true);
  };

  const addCoins = async () => {
    if (!currentUser) return;
    await localDb.updateDoc('users', currentUser.uid, { balance: (balance || 0) + 1000 });
  };

  useEffect(() => {
    if (!currentUser) return;
    
    const unsubscribe = localDb.onSnapshot('users', (users) => {
      const me = users.find(u => u.uid === currentUser.uid);
      if (me) setBalance(me.balance || 0);
    });
    return unsubscribe;
  }, []);

  const addReaction = async (messageId: string, messageAuthorId: string, reaction: string, quantity: number) => {
    if (balance < quantity) {
      alert('Недостаточно монет!');
      return;
    }
    
    const msg = await localDb.getDoc('messages', messageId);
    const reactions = msg.reactions || {};
    reactions[currentUser!.uid] = { reaction, quantity, permanent: true };
    
    await localDb.updateDoc('messages', messageId, { reactions });
    await localDb.updateDoc('users', currentUser!.uid, { balance: balance - quantity });
    
    const author = await localDb.getDoc('users', messageAuthorId);
    await localDb.updateDoc('users', messageAuthorId, { balance: (author.balance || 0) + quantity });
    
    await localDb.addDoc('messages', {
      conversationId,
      text: `Вам было передано ${quantity} платных монет ${reaction}`,
      createdAt: new Date().toISOString(),
      type: 'system',
      senderId: 'system'
    });

    setShowReactionPanel(null);
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!currentUser) return;

    const fetchConversation = async () => {
      const conv = await localDb.getDoc('conversations', conversationId);
      if (conv) {
        const otherUserId = conv.participants?.find((id: string) => id !== currentUser.uid);
        if (otherUserId) {
          const userData = await localDb.getDoc('users', otherUserId);
          if (userData) setOtherUser(userData);
        }
      }
    };

    fetchConversation();

    const unsubscribe = localDb.onSnapshot('messages', (msgs) => {
      const filtered = msgs
        .filter(m => m.conversationId === conversationId && !m.deleted)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      setMessages(filtered);
      
      // Mark as read
      const unread = filtered.filter(m => m.senderId !== currentUser.uid && m.status !== 'read');
      if (unread.length > 0) {
        const updates = unread.map(m => ({ id: m.id, data: { status: 'read' } }));
        localDb.batchUpdate('messages', updates);
        localDb.updateDoc('conversations', conversationId, {
          [`unreadCount.${currentUser.uid}`]: 0
        });
      }
    });
    return unsubscribe;
  }, [conversationId]);

  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      
      if (mediaToSend.length + files.length > 4) {
        setUploadError('Максимум 4 файла за одно сообщение.');
        setTimeout(() => setUploadError(null), 3000);
        return;
      }

      const newMedia = files.map(file => {
        const isVideo = file.type.startsWith('video/');
        const isImage = file.type.startsWith('image/');
        return {
          url: URL.createObjectURL(file),
          type: (isImage ? 'image' : isVideo ? 'video' : 'file') as 'image' | 'video' | 'file',
          file: file
        };
      });

      setMediaToSend(prev => [...prev, ...newMedia]);
      
      // Reset input so the same file can be selected again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeMedia = (index: number) => {
    setMediaToSend(prev => {
      const newMedia = [...prev];
      URL.revokeObjectURL(newMedia[index].url);
      newMedia.splice(index, 1);
      return newMedia;
    });
  };

  const sendMessage = async () => {
    if ((!newMessage.trim() && mediaToSend.length === 0) || !currentUser || isUploading) return;
    
    setIsUploading(true);
    const messageText = newMessage.trim();
    const mediaFiles = [...mediaToSend];
    setNewMessage('');
    setMediaToSend([]);
    
    try {
      const uploadedMedia = mediaFiles.map(m => ({
        url: m.url,
        type: m.type,
        name: m.file.name
      }));

      const messageData = {
        conversationId,
        senderId: currentUser.uid,
        createdAt: new Date().toISOString(),
        status: 'sent',
        text: messageText,
        media: uploadedMedia.length > 0 ? uploadedMedia : undefined
      };

      await localDb.addDoc('messages', messageData);
      
      let lastMsgText = messageText || (uploadedMedia[0].type === 'video' ? '📹 Видео' : uploadedMedia[0].type === 'image' ? '📷 Фотография' : '📄 Файл');
      
      const updateData: any = {
        lastMessage: lastMsgText,
        lastMessageSenderId: currentUser.uid,
        updatedAt: new Date().toISOString()
      };

      if (otherUser?.uid) {
        const conv = await localDb.getDoc('conversations', conversationId);
        const unreadCount = conv.unreadCount || {};
        unreadCount[otherUser.uid] = (unreadCount[otherUser.uid] || 0) + 1;
        updateData.unreadCount = unreadCount;
      }

      await localDb.updateDoc('conversations', conversationId, updateData);
    } catch (error: any) {
      setUploadError('Ошибка: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const downloadFile = async (url: string, fileName: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName || 'download';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Download error:", error);
      alert('Ошибка при скачивании файла.');
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full bg-[#000000] relative overflow-x-hidden select-none">
      {/* Selection Panel */}
      {isSelectionMode && (
        <div className="absolute top-20 left-4 right-4 z-40 bg-[#1c1c1e] p-2 rounded-2xl flex justify-between items-center shadow-2xl border border-white/10">
          <button onClick={selectAllMessages} className="text-white text-sm">Выбрать все</button>
          <div className="flex gap-2">
            {/* Copy disabled per request */}
            <button className="text-gray-500 text-sm cursor-not-allowed">Копировать</button>
            <button onClick={deleteSelectedMessages} className="text-red-500 text-sm">Удалить</button>
          </div>
          <button onClick={() => { setSelectedMessages(new Set()); setIsSelectionMode(false); }} className="text-white text-sm">Отмена</button>
        </div>
      )}
      {/* Floating Ostrovok-style Header */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-[95%] max-w-md bg-[#1c1c1e]/80 backdrop-blur-xl border border-white/10 rounded-full p-1.5 flex items-center justify-between shadow-2xl">
        <button onClick={onBack} className="w-10 h-10 flex items-center justify-center text-white hover:text-[#C4F000] bg-white/5 rounded-full transition-colors shrink-0">
          <ChevronLeft size={24} strokeWidth={2} />
        </button>
        
        <div className="flex items-center gap-3 overflow-hidden px-2">
          <div className="w-8 h-8 rounded-full bg-[#2c2c2e] flex items-center justify-center overflow-hidden shrink-0">
            {otherUser?.avatarUrl ? (
              <img src={otherUser.avatarUrl} alt={otherUser.username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <User size={16} className="text-gray-500" />
            )}
          </div>
          <div className="flex flex-col items-start truncate">
            <h2 className="text-white font-bold text-sm leading-tight truncate w-full">
              {otherUser ? (otherUser.displayName || otherUser.username) : 'Чат'}
            </h2>
            {otherUser && (
              <p className="text-[#C4F000] text-[10px] font-medium truncate w-full">@{otherUser.username}</p>
            )}
          </div>
        </div>
        
        <div className="w-10 shrink-0"></div> {/* Spacer for centering */}
      </div>
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 pt-24 pb-32 space-y-4 scrollbar-hide">
        {messages.map(msg => {
          const isMe = msg.senderId === currentUser?.uid;
          const isSelected = selectedMessages.has(msg.id);
          return (
            <div 
              key={msg.id} 
              className={`flex flex-col ${msg.senderId === 'system' ? 'items-center my-2' : isMe ? 'items-end' : 'items-start'} ${isSelectionMode ? 'cursor-pointer' : ''}`}
              onClick={() => isSelectionMode && toggleMessageSelection(msg.id)}
              onContextMenu={(e) => { e.preventDefault(); setLongPressMessageId(msg.id); }}
            >
              {msg.senderId === 'system' ? (
                <div className="bg-[#2c2c2e] text-white/70 text-xs px-4 py-1.5 rounded-full border border-white/5 shadow-sm">
                  {msg.text}
                </div>
              ) : (
                <div 
                  className={`relative px-4 py-2.5 rounded-3xl max-w-[85%] shadow-sm ${
                    isSelected ? 'ring-2 ring-[#C4F000]' : ''
                  } ${
                    isMe 
                      ? 'bg-[#C4F000] text-black rounded-br-sm' 
                      : 'bg-[#1c1c1e] text-white rounded-bl-sm border border-white/5'
                  }`}
                >
                {longPressMessageId === msg.id && (
                  <div className={`absolute -top-20 ${isMe ? 'right-0' : 'left-0'} bg-[#1c1c1e] p-3 rounded-2xl flex gap-3 z-50 border border-white/10 shadow-2xl min-w-max`}>
                    {['👍', '❤️', '😂', '😮'].map(r => (
                      <button key={r} onClick={() => { setLongPressMessageId(null); setShowReactionPanel(r); }} className="text-3xl hover:scale-125 transition-transform">{r}</button>
                    ))}
                  </div>
                )}
                
                {showReactionPanel && longPressMessageId === msg.id && (
                  <div className={`absolute -top-40 ${isMe ? 'right-0' : 'left-0'} bg-[#1c1c1e] p-4 rounded-2xl flex flex-col gap-2 z-50 border border-white/10 shadow-2xl min-w-[200px]`}>
                    <p className="text-white text-sm">Ваш баланс: {balance} монет</p>
                    <div className="flex gap-2">
                      {[1, 5, 10].map(q => (
                        <button key={q} onClick={() => addReaction(msg.id, msg.senderId, showReactionPanel, q)} className="bg-blue-500 text-white px-4 py-2 rounded-full text-sm font-bold flex items-center gap-1 hover:bg-blue-600">
                          {q} <span className="text-xl animate-bounce">{showReactionPanel}</span>
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setShowReactionPanel(null)} className="text-gray-400 text-xs mt-2">Отмена</button>
                  </div>
                )}
                {/* Media support */}
                {msg.media && msg.media.length > 0 ? (
                  <div className={`grid gap-1 mb-2 mt-1 ${msg.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {msg.media.map((m: any, i: number) => (
                      <div 
                        key={i}
                        className="cursor-pointer relative rounded-2xl overflow-hidden shadow-sm aspect-square"
                        onClick={() => {
                          if (isSelectionMode) toggleMessageSelection(msg.id);
                          else if (m.type === 'image') setFullscreenMedia({ url: m.url, type: 'image' });
                          else if (m.type === 'video') setFullscreenMedia({ url: m.url, type: 'video' });
                          else downloadFile(m.url, m.name);
                        }}
                      >
                        {m.type === 'video' ? (
                          <>
                            <video src={m.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm">
                              <PlayCircle size={32} className="text-white opacity-90" />
                            </div>
                          </>
                        ) : m.type === 'image' ? (
                          <img src={m.url} alt="Attached" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-white/10 text-white p-2 text-center">
                            <Paperclip size={32} className="mb-2" />
                            <span className="text-xs truncate w-full">{m.name || 'Файл'}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : null}
                {/* Media support */}
                {(msg.mediaUrl || msg.imageUrl) && (
                  <div 
                    className="mb-2 mt-1 cursor-pointer relative rounded-2xl overflow-hidden shadow-sm"
                    onClick={() => {
                      if (isSelectionMode) toggleMessageSelection(msg.id);
                      else setFullscreenMedia({ url: msg.mediaUrl || msg.imageUrl, type: msg.mediaType || 'image' });
                    }}
                  >
                    {msg.mediaType === 'video' ? (
                      <div className="relative">
                        <video src={msg.mediaUrl || msg.imageUrl} className="max-w-full h-auto max-h-64 object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm">
                          <PlayCircle size={40} className="text-white opacity-90" />
                        </div>
                      </div>
                    ) : (
                      <img src={msg.mediaUrl || msg.imageUrl} alt="Attached" className="max-w-full h-auto max-h-64 object-cover" referrerPolicy="no-referrer" />
                    )}
                  </div>
                )}
                {msg.text && <p className="break-words text-[15px] leading-relaxed">{msg.text}</p>}
                
                {msg.reactions && (
                  <div className="flex gap-1 mt-1">
                    {Object.entries(msg.reactions).map(([uid, data]: [string, any], i: number) => (
                      <span key={i} className="bg-white/10 rounded-full px-1.5 py-0.5 text-xs flex items-center gap-1">
                        {data.reaction} <span className="text-[10px] text-white/60">{data.quantity}</span>
                      </span>
                    ))}
                  </div>
                )}
                
                <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-black/60' : 'text-white/40'}`}>
                  <span className="text-[10px] font-medium">{formatTime(msg.createdAt)}</span>
                  {isMe && (
                    msg.status === 'read' ? (
                      <CheckCheck size={14} className="text-blue-600" />
                    ) : (
                      <Check size={14} />
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        )
      })}
      <div ref={messagesEndRef} />
    </div>

      {/* Floating Input Area */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 w-[95%] max-w-md flex flex-col gap-2">
        {uploadError && (
          <div className="bg-red-500/90 text-white text-xs px-4 py-2 rounded-2xl self-center shadow-lg text-center">
            {uploadError}
          </div>
        )}
        
        {mediaToSend.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 px-2 scrollbar-hide">
            {mediaToSend.map((media, index) => (
              <div key={index} className="relative shrink-0 bg-[#1c1c1e]/90 backdrop-blur-xl border border-white/10 p-1.5 rounded-2xl shadow-2xl">
                {media.type === 'video' ? (
                  <video src={media.url} className="h-20 w-20 rounded-xl object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <img src={media.url} alt="Preview" className="h-20 w-20 rounded-xl object-cover" referrerPolicy="no-referrer" />
                )}
                <button 
                  onClick={() => removeMedia(index)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg border border-white/10 hover:bg-red-600 transition-colors z-10"
                >
                  <X size={12} strokeWidth={3} />
                </button>
              </div>
            ))}
          </div>
        )}
        
        <div className="bg-[#1c1c1e]/80 backdrop-blur-xl border border-white/10 rounded-[32px] p-1.5 flex items-end gap-2 shadow-2xl">
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || mediaToSend.length >= 4}
            className={`p-3 transition-colors shrink-0 mb-0.5 ml-1 ${isUploading || mediaToSend.length >= 4 ? 'text-gray-600 cursor-not-allowed' : 'text-gray-400 hover:text-white'}`}
          >
            <Paperclip size={22} />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleMediaSelect} 
            accept="*"
            multiple
            className="hidden" 
          />
          <textarea 
            value={newMessage} 
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            disabled={isUploading}
            className="flex-1 bg-transparent text-white py-3.5 outline-none resize-none max-h-32 min-h-[48px] text-[15px] scrollbar-hide disabled:opacity-50"
            placeholder="Сообщение..."
            rows={1}
          />
          <AnimatePresence>
            {(newMessage.trim() || mediaToSend.length > 0) ? (
              <motion.button 
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                onClick={sendMessage} 
                disabled={isUploading}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors shrink-0 mb-0.5 mr-0.5 shadow-lg ${isUploading ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-[#C4F000] text-black hover:bg-[#a3c900]'}`}
              >
                {isUploading ? <Loader2 size={22} className="animate-spin" /> : <ArrowUp size={22} strokeWidth={2.5} />}
              </motion.button>
            ) : (
              <div className="w-11 h-11 shrink-0 mb-0.5 mr-0.5"></div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Fullscreen Media Viewer */}
      <AnimatePresence>
        {fullscreenMedia && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center"
          >
            <button 
              onClick={() => setFullscreenMedia(null)}
              className="absolute top-6 right-6 text-white/70 hover:text-white p-3 bg-white/10 rounded-full backdrop-blur-md transition-colors z-50"
            >
              <X size={24} />
            </button>
            <div className="w-full h-full flex items-center justify-center p-4">
              {fullscreenMedia.type === 'video' ? (
                <video src={fullscreenMedia.url} controls autoPlay className="max-w-full max-h-full rounded-2xl shadow-2xl" referrerPolicy="no-referrer" />
              ) : (
                <img src={fullscreenMedia.url} alt="Fullscreen" className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl" referrerPolicy="no-referrer" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
