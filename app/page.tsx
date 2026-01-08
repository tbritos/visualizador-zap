"use client";
import { useEffect, useState, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { User, MessageSquare, RefreshCw } from 'lucide-react';

// Conexão com o Supabase usando as variáveis do .env.local
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!
);

interface Message {
  id: string;
  phone: string;
  content: string;
  direction: 'inbound' | 'outbound';
  created_at: string;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [phones, setPhones] = useState<string[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchContacts();

    const channel = supabase.channel('realtime_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        fetchContacts(); 
        if (selectedPhone === payload.new.phone) {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [selectedPhone]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  async function fetchContacts() {
    const { data } = await supabase
      .from('messages')
      .select('phone, created_at')
      .order('created_at', { ascending: false });

    if (data) {
      const uniquePhones = Array.from(new Set(data.map(item => item.phone)));
      setPhones(uniquePhones);
    }
  }

  async function loadChat(phone: string) {
    setSelectedPhone(phone);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('phone', phone)
      .order('created_at', { ascending: true });
    
    if (data) setMessages(data as Message[]);
  }

  return (
    <div className="flex h-screen bg-gray-100 font-sans overflow-hidden text-gray-800">
      
      {/* 1. BARRA LATERAL */}
      <div className="w-1/3 max-w-sm bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 bg-[#00a884] text-white flex justify-between items-center shadow-md z-10">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <MessageSquare size={20} /> Conversas
          </h2>
          <button onClick={fetchContacts} className="hover:bg-[#008f6f] p-1 rounded-full transition">
            <RefreshCw size={18} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {phones.map((phone) => (
            <div
              key={phone}
              onClick={() => loadChat(phone)}
              className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition flex items-center gap-3
                ${selectedPhone === phone ? 'bg-emerald-50 border-l-4 border-l-[#00a884]' : ''}`}
            >
              <div className="bg-gray-200 p-3 rounded-full text-gray-500">
                <User size={20} />
              </div>
              <div className="overflow-hidden">
                <p className="font-medium text-gray-800">{phone}</p>
                <p className="text-xs text-gray-400 truncate">Clique para ver histórico</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. ÁREA DO CHAT */}
      <div className="flex-1 flex flex-col bg-[#efeae2] relative">
        <div className="absolute inset-0 opacity-40 pointer-events-none" 
             style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")' }}>
        </div>

        {selectedPhone ? (
          <>
            <div className="p-3 bg-gray-100 border-b border-gray-200 flex items-center gap-3 shadow-sm z-10">
              <div className="bg-gray-300 p-2 rounded-full text-gray-600">
                <User size={20} />
              </div>
              <span className="font-semibold text-gray-700">{selectedPhone}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 z-0" ref={scrollRef}>
              {messages.map((msg) => {
                const isBot = msg.direction === 'outbound';
                return (
                  <div key={msg.id} className={`flex ${isBot ? 'justify-end' : 'justify-start'}`}>
                    <div 
                      className={`max-w-[70%] p-2 px-3 rounded-lg shadow-sm text-sm relative leading-relaxed
                        ${isBot ? 'bg-[#d9fdd3] rounded-tr-none text-black' : 'bg-white rounded-tl-none text-black'}`}
                    >
                      <p>{msg.content}</p>
                      <div className="text-[10px] text-gray-500 text-right mt-1 min-w-[50px]">
                        {new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 z-10">
            <MessageSquare size={64} className="mb-4 opacity-30" />
            <p className="text-lg font-medium opacity-60">Selecione uma conversa para começar</p>
          </div>
        )}
      </div>
    </div>
  );
}