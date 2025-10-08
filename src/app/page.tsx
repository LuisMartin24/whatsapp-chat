'use client';

import { useState, useEffect } from 'react';
import type { Message, Conversation } from '../types/whatsapp';

export default function WhatsAppChat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentChat, setCurrentChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesCache, setMessagesCache] = useState<Record<string, Message[]>>({});

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

  useEffect(() => {
    const loadConversationsData = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/conversations`);
        if (res.ok) {
          const data = await res.json();
          setConversations(data.conversations || []);
        }
      } catch (err) {
        console.error('Error:', err);
      }
    };

    const loadCurrentChatMessages = async () => {
      if (currentChat && !messagesLoading) {
        try {
          const res = await fetch(`${API_BASE}/api/messages?user=${currentChat}`);
          if (res.ok) {
            const data = await res.json();
            const newMessages = data.messages || [];
            setMessages(newMessages);
            setMessagesCache(prev => ({ ...prev, [currentChat]: newMessages }));
          }
        } catch (err) {
          console.error('Error:', err);
        }
      }
    };

    loadConversationsData();
    const interval = setInterval(() => {
      loadConversationsData();
      loadCurrentChatMessages();
    }, 15000);
    return () => clearInterval(interval);
  }, [currentChat, API_BASE, messagesLoading]);

  useEffect(() => {
    setLoading(false);
  }, []);

  const selectChat = async (phone: string) => {
    setCurrentChat(phone);

    if (!messagesCache[phone]) {
      setMessagesLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/messages?user=${phone}`);
        if (res.ok) {
          const data = await res.json();
          const newMessages = data.messages || [];
          setMessages(newMessages);
          setMessagesCache(prev => ({ ...prev, [phone]: newMessages }));
        }
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setMessagesLoading(false);
      }
    } else {
      setMessages(messagesCache[phone]);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentChat) {
      alert('Escribe un mensaje y selecciona un chat');
      return;
    }

    const url = `${API_BASE}/api/send`;
    const payload = {
      to: currentChat,
      message: newMessage
    };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        const messageText = newMessage; // Guardar el texto antes de limpiarlo
        setNewMessage('');

        // Agregar mensaje inmediatamente al caché y estado actual
        const newMessageObj: Message = {
          id: Date.now(),
          wa_message_id: data.message_id || `outgoing_${Date.now()}`,
          from_number: currentChat,
          message_content: messageText,
          message_type: 'text',
          timestamp: new Date().toISOString(),
          is_incoming: false
        };

        const updatedMessages = [...messages, newMessageObj];
        setMessages(updatedMessages);
        setMessagesCache(prev => ({ ...prev, [currentChat]: updatedMessages }));

      } else {
        alert('❌ Error: ' + (data.error || data));
      }
    } catch (err) {
      console.error('Error completo:', err);
      alert('❌ Error de conexión: ' + (err instanceof Error ? err.message : 'Error desconocido'));
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-white">
      {/* Sidebar - Conversaciones */}
      <div className="w-80 border-r border-gray-200 flex flex-col">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">💬 WhatsApp Chat</h1>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No hay conversaciones
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.phone}
                onClick={() => selectChat(conv.phone)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
                  currentChat === conv.phone ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-gray-900">
                      {conv.phone}
                    </div>
                    <div className="text-sm text-gray-500 truncate">
                      {conv.last_message}
                    </div>
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatTime(conv.last_message_time)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {currentChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              <div className="font-medium text-gray-900">
                {currentChat}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-gray-500">Cargando mensajes...</div>
                </div>
              ) : (
                messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.is_incoming ? 'justify-start' : 'justify-end'
                  }`}
                >
                  <div
                    className={`max-w-xs px-4 py-2 rounded-lg ${
                      message.is_incoming
                        ? 'bg-gray-200 text-gray-800'
                        : 'bg-green-500 text-white'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-line">{message.message_content}</p>
                    <p className={`text-xs mt-1 ${
                      message.is_incoming ? 'text-gray-500' : 'text-green-100'
                    }`}>
                      {formatTime(message.timestamp)}
                    </p>
                  </div>
                </div>
                ))
            )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Escribe un mensaje... (Enter + Shift para nueva línea)"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                />
                <button
                  onClick={sendMessage}
                  className="px-6 py-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition"
                >
                  Enviar
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Selecciona una conversación para comenzar
          </div>
        )}
      </div>
    </div>
  );
}