import React, { useEffect, useState } from 'react';
import { localDb } from '../lib/localDb';
import { Search, User } from 'lucide-react';

export default function ConversationsList({ 
  onSelectConversation,
  searchQuery,
  setSearchQuery
}: { 
  onSelectConversation: (id: string) => void,
  searchQuery: string,
  setSearchQuery: (q: string) => void
}) {
  const [conversations, setConversations] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [userProfiles, setUserProfiles] = useState<Record<string, any>>({});
  const currentUser = localDb.getCurrentUser();

  useEffect(() => {
    if (!currentUser) return;
    
    const unsubscribe = localDb.onSnapshot('conversations', async (convs) => {
      const filteredConvs = convs.filter(c => c.participants?.includes(currentUser.uid));
      
      // Sort on client side
      filteredConvs.sort((a, b) => {
        const timeA = new Date(a.updatedAt || 0).getTime();
        const timeB = new Date(b.updatedAt || 0).getTime();
        return timeB - timeA;
      });
      
      setConversations(filteredConvs);

      // Fetch profiles for other participants
      const profiles: Record<string, any> = { ...userProfiles };
      let updated = false;

      for (const conv of filteredConvs) {
        const otherUserId = conv.participants?.find((id: string) => id !== currentUser.uid);
        if (otherUserId && !profiles[otherUserId]) {
          const userData = await localDb.getDoc('users', otherUserId);
          if (userData) {
            profiles[otherUserId] = userData;
            updated = true;
          }
        }
      }
      
      if (updated) {
        setUserProfiles(profiles);
      }
    });
    return unsubscribe;
  }, [currentUser?.uid]);

  useEffect(() => {
    const searchUsers = async () => {
      if (searchQuery.trim().length < 2) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      
      const unsubscribe = localDb.onSnapshot('users', (users) => {
        const cleanQuery = searchQuery.trim().toLowerCase();
        const results = users.filter(u => 
          u.uid !== currentUser?.uid && 
          u.username.toLowerCase().includes(cleanQuery)
        );
        setSearchResults(results);
        setIsSearching(false);
      });
      
      return unsubscribe;
    };

    const timeoutId = setTimeout(searchUsers, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const startChat = async (otherUser: any) => {
    if (!currentUser) return;
    
    // Check if chat already exists
    const existingChat = conversations.find(c => 
      c.participants?.includes(currentUser.uid) && 
      c.participants?.includes(otherUser.uid)
    );

    if (existingChat) {
      onSelectConversation(existingChat.id);
      setSearchQuery('');
      return;
    }

    // Create new chat
    const newChat = {
      participants: [currentUser.uid, otherUser.uid],
      lastMessage: '',
      updatedAt: new Date().toISOString()
    };
    const ref = await localDb.addDoc('conversations', newChat);
    onSelectConversation(ref.id);
    setSearchQuery('');
  };

  return (
    <div className="p-4 flex flex-col h-full">
      <h2 className="text-white font-bold text-2xl mb-4">Чаты</h2>

      <div className="flex-1 overflow-y-auto">
        {searchQuery.length >= 2 ? (
          <div>
            <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-3">Результаты поиска</h3>
            {isSearching ? (
              <p className="text-gray-500 text-center py-4">Поиск...</p>
            ) : searchResults.length > 0 ? (
              searchResults.map(user => (
                <div key={user.id} onClick={() => startChat(user)} className="bg-[#1c1c1e] p-4 rounded-2xl mb-2 cursor-pointer hover:bg-[#2c2c2e] transition-colors flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#2c2c2e] flex items-center justify-center overflow-hidden">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User size={20} className="text-gray-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-white font-bold">{user.displayName || user.username}</p>
                    <p className="text-gray-500 text-sm">@{user.username}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">Пользователи не найдены</p>
            )}
          </div>
        ) : (
          <div>
            <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-3">Ваши диалоги</h3>
            {conversations.map(conv => {
              const otherUserId = conv.participants?.find((id: string) => id !== currentUser?.uid);
              const otherUser = otherUserId ? userProfiles[otherUserId] : null;
              const isMeLastSender = conv.lastMessageSenderId === currentUser?.uid;
              const unreadCount = conv.unreadCount?.[currentUser?.uid || ''] || 0;

              return (
                <div key={conv.id} onClick={() => onSelectConversation(conv.id)} className="bg-[#1c1c1e] p-4 rounded-2xl mb-2 cursor-pointer hover:bg-[#2c2c2e] transition-colors flex items-center gap-3 relative">
                  <div className="w-12 h-12 rounded-full bg-[#2c2c2e] flex items-center justify-center overflow-hidden shrink-0">
                    {otherUser?.avatarUrl ? (
                      <img src={otherUser.avatarUrl} alt={otherUser.username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User size={24} className="text-gray-500" />
                    )}
                  </div>
                  <div className="flex-1 overflow-hidden pr-8">
                    <p className="text-white font-bold truncate">
                      {otherUser ? (otherUser.displayName || otherUser.username) : 'Неизвестный пользователь'}
                    </p>
                    <p className="text-gray-500 text-sm truncate flex items-center gap-1">
                      {isMeLastSender && <span className="text-white">Вы:</span>}
                      <span className="truncate">{conv.lastMessage || 'Новый чат'}</span>
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-[#C4F000] text-black text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                      {unreadCount}
                    </div>
                  )}
                </div>
              );
            })}
            {conversations.length === 0 && (
              <p className="text-gray-500 text-center mt-10">У вас пока нет чатов</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
