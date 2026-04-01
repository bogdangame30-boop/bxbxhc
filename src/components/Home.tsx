import React, { useState } from 'react';
import ConversationsList from './ConversationsList';
import ChatDetail from './ChatDetail';

export default function Home({ 
  selectedConversation, 
  setSelectedConversation,
  searchQuery,
  setSearchQuery
}: { 
  selectedConversation: string | null, 
  setSelectedConversation: (id: string | null) => void,
  searchQuery: string,
  setSearchQuery: (q: string) => void
}) {
  return (
    <div className="flex flex-col h-full text-gray-400 font-medium">
      {selectedConversation ? (
        <ChatDetail conversationId={selectedConversation} onBack={() => setSelectedConversation(null)} />
      ) : (
        <ConversationsList 
          onSelectConversation={setSelectedConversation} 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />
      )}
    </div>
  );
}
