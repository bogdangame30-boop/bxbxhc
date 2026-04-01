import React, { useState, useEffect } from 'react';
import { localDb } from '../lib/localDb';
import { Check, CheckCheck, SendHorizontal, MessageCircle, Star } from 'lucide-react';

interface Message {
  id: string;
  text: string;
  senderId: string;
  createdAt: any;
  status: 'sent' | 'read';
  chatType: 'general' | 'favorites';
}

interface ChatProps {
  hideTabs?: boolean;
  defaultChatType?: 'general' | 'favorites';
}

export default function Chat({ hideTabs = false, defaultChatType = 'general' }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatType, setChatType] = useState<'general' | 'favorites'>(defaultChatType);
  const currentUser = localDb.getCurrentUser();

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = localDb.onSnapshot('messages', (msgs) => {
      const filtered = msgs
        .filter(m => {
          if (chatType === 'favorites') {
            return m.chatType === 'favorites' && m.senderId === currentUser.uid;
          }
          return m.chatType === 'general';
        })
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      setMessages(filtered);
      
      // Mark received messages as read
      const unread = filtered.filter(msg => msg.senderId !== currentUser.uid && msg.status === 'sent');
      if (unread.length > 0) {
        const updates = unread.map(msg => ({ id: msg.id, data: { status: 'read' } }));
        localDb.batchUpdate('messages', updates);
      }
    });
    return unsubscribe;
  }, [chatType, currentUser?.uid]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentUser) return;
    await localDb.addDoc('messages', {
      text: newMessage,
      senderId: currentUser.uid,
      createdAt: new Date().toISOString(),
      status: 'sent',
      chatType
    });
    setNewMessage('');
  };

  return (
    <div className="flex flex-col h-full p-4">
      {!hideTabs && (
        <div className="flex gap-2 mb-4">
          <button 
            onClick={() => setChatType('general')}
            className={`flex-1 py-2 rounded-full ${chatType === 'general' ? 'bg-[#C4F000] text-black' : 'bg-[#1c1c1e] text-white'}`}
          >
            <MessageCircle size={16} className="inline mr-2" /> Общий
          </button>
          <button 
            onClick={() => setChatType('favorites')}
            className={`flex-1 py-2 rounded-full ${chatType === 'favorites' ? 'bg-[#C4F000] text-black' : 'bg-[#1c1c1e] text-white'}`}
          >
            <Star size={16} className="inline mr-2" /> Избранное
          </button>
        </div>
      )}
      <div className="flex-1 overflow-y-auto mb-4 space-y-2">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.senderId === currentUser?.uid ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-3 rounded-2xl max-w-[80%] ${msg.senderId === currentUser?.uid ? 'bg-[#C4F000] text-black' : 'bg-[#1c1c1e] text-white'}`}>
              {msg.text}
              {msg.senderId === currentUser?.uid && (
                <span className="ml-2 text-[10px] opacity-70">
                  {msg.status === 'read' ? <CheckCheck size={12} /> : <Check size={12} />}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input 
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          className="flex-1 bg-[#1c1c1e] rounded-full px-5 py-3 text-white outline-none"
          placeholder="Сообщение..."
        />
        <button onClick={sendMessage} className="bg-[#C4F000] p-3 rounded-full text-black hover:scale-105 transition-transform">
          <SendHorizontal size={20} />
        </button>
      </div>
    </div>
  );
}
