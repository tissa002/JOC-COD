import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Send, 
  MoreVertical, 
  Phone, 
  User, 
  Clock, 
  Check, 
  CheckCheck,
  MessageSquare,
  Bot,
  Image as ImageIcon,
  Paperclip,
  Smile,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  where,
  limit,
  Timestamp,
  getDocs
} from 'firebase/firestore';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { Chat, ChatMessage } from '../types';
import { sendWhatsAppMessage } from '../lib/whatsapp';
import { toast } from 'sonner';

const Chats: React.FC = () => {
  const { settings } = useOffline();
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';
  
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedChat = chats.find(c => c.id === selectedChatId);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen to chats
  useEffect(() => {
    const q = query(collection(db, 'chats'), orderBy('lastMessageTime', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Chat[];
      setChats(chatList);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Listen to messages for selected chat
  useEffect(() => {
    if (!selectedChatId) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'chatMessages'),
      where('chatId', '==', selectedChatId),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messageList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(messageList);
      
      // Mark as read
      const unreadMessages = snapshot.docs.filter(d => d.data().status !== 'read' && d.data().direction === 'inbound');
      unreadMessages.forEach(async (d) => {
        await updateDoc(doc(db, 'chatMessages', d.id), { status: 'read' });
      });
      
      // Update chat unread count
      if (unreadMessages.length > 0) {
        updateDoc(doc(db, 'chats', selectedChatId), { unreadCount: 0 });
      }
    });

    return () => unsubscribe();
  }, [selectedChatId]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newMessage.trim() || !selectedChatId || !selectedChat) return;

    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      // 1. Send via WhatsApp API
      if (storeSettings?.chatbotConfig?.active) {
        await sendWhatsAppMessage(selectedChat.customerPhone, messageText, storeSettings.chatbotConfig);
      } else {
        toast.error(isRtl ? 'إعدادات الواتساب غير مفعلة' : 'WhatsApp settings are not active');
        return;
      }

      // 2. Save to Firestore
      const messageData: Partial<ChatMessage> = {
        chatId: selectedChatId,
        text: messageText,
        sender: 'staff',
        direction: 'outbound',
        type: 'text',
        status: 'sent',
        timestamp: new Date().toISOString(),
        senderId: auth.currentUser?.uid || 'system'
      };

      await addDoc(collection(db, 'chatMessages'), messageData);

      // 3. Update Chat
      await updateDoc(doc(db, 'chats', selectedChatId), {
        lastMessage: messageText,
        lastMessageTime: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(isRtl ? 'فشل إرسال الرسالة' : 'Failed to send message');
    }
  };

  const filteredChats = chats.filter(chat => 
    chat.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    chat.customerPhone.includes(searchTerm)
  );

  return (
    <div className={cn("h-[calc(100vh-120px)] flex bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm", isRtl ? "flex-row-reverse" : "")}>
      {/* Sidebar */}
      <div className={cn("w-full md:w-80 lg:w-96 flex flex-col border-slate-200 dark:border-slate-800", isRtl ? "border-l" : "border-r", selectedChatId ? "hidden md:flex" : "flex")}>
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isRtl ? 'المحادثات' : 'Conversations'}
            </h1>
            <div className="p-2 bg-green-500/10 rounded-xl">
              <Bot className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder={isRtl ? 'بحث في المحادثات...' : 'Search chats...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all",
                isRtl ? "text-right" : ""
              )}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-bold text-slate-500">{isRtl ? 'جاري التحميل...' : 'Loading chats...'}</p>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-300">
                <MessageSquare className="w-8 h-8" />
              </div>
              <p className="text-sm font-bold text-slate-500">{isRtl ? 'لا توجد محادثات' : 'No conversations found'}</p>
            </div>
          ) : (
            filteredChats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => setSelectedChatId(chat.id)}
                className={cn(
                  "w-full p-4 flex items-center gap-4 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800/50",
                  selectedChatId === chat.id && "bg-primary/5 dark:bg-primary/10 border-l-4 border-l-primary",
                  isRtl ? "flex-row-reverse text-right" : "text-left"
                )}
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center text-slate-500 font-black text-lg flex-shrink-0">
                  {chat.customerName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">{chat.customerName}</h3>
                    <span className="text-[10px] font-bold text-slate-400">
                      {new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-500 truncate">{chat.lastMessage}</p>
                    {chat.unreadCount > 0 && (
                      <span className="w-5 h-5 bg-primary text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-lg shadow-primary/30">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={cn("flex-1 flex flex-col bg-slate-50/50 dark:bg-slate-900/50", !selectedChatId ? "hidden md:flex" : "flex")}>
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className={cn("p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
              <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                <button 
                  onClick={() => setSelectedChatId(null)}
                  className="md:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                >
                  <ChevronLeft className={cn("w-6 h-6", isRtl ? "rotate-180" : "")} />
                </button>
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black">
                  {selectedChat.customerName[0]}
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{selectedChat.customerName}</h2>
                  <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {selectedChat.customerPhone}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all">
                  <Phone className="w-5 h-5" />
                </button>
                <button className="p-2.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
              {messages.map((msg, i) => {
                const isOutbound = msg.direction === 'outbound';
                const showAvatar = i === 0 || messages[i-1].direction !== msg.direction;
                
                return (
                  <div 
                    key={msg.id} 
                    className={cn(
                      "flex items-end gap-3",
                      isOutbound ? (isRtl ? "flex-row" : "flex-row-reverse") : (isRtl ? "flex-row-reverse" : "flex-row")
                    )}
                  >
                    {!isOutbound && showAvatar && (
                      <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-500 flex-shrink-0">
                        {selectedChat.customerName[0]}
                      </div>
                    )}
                    {!isOutbound && !showAvatar && <div className="w-8" />}
                    
                    <div className={cn(
                      "max-w-[70%] space-y-1",
                      isOutbound ? "items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "p-4 rounded-2xl text-sm font-bold shadow-sm",
                        isOutbound 
                          ? "bg-primary text-white rounded-br-none" 
                          : "bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-none border border-slate-100 dark:border-slate-700"
                      )}>
                        {msg.text}
                      </div>
                      <div className={cn("flex items-center gap-1.5 px-1", isOutbound ? "justify-end" : "justify-start")}>
                        <span className="text-[9px] font-bold text-slate-400">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isOutbound && (
                          msg.status === 'read' ? <CheckCheck className="w-3 h-3 text-blue-400" /> :
                          msg.status === 'delivered' ? <CheckCheck className="w-3 h-3 text-slate-300" /> :
                          <Check className="w-3 h-3 text-slate-300" />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
              <form 
                onSubmit={handleSendMessage}
                className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}
              >
                <div className="flex items-center gap-1">
                  <button type="button" className="p-2.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all">
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <button type="button" className="p-2.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all">
                    <Smile className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex-1 relative">
                  <input 
                    type="text"
                    placeholder={isRtl ? 'اكتب رسالتك هنا...' : 'Type your message...'}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-primary transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="p-3.5 bg-primary text-white rounded-2xl shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:shadow-none"
                >
                  <Send className={cn("w-5 h-5", isRtl ? "rotate-180" : "")} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
            <div className="w-32 h-32 bg-white dark:bg-slate-900 rounded-[3rem] shadow-vibrant flex items-center justify-center text-primary relative">
              <MessageSquare className="w-16 h-16" />
              <div className="absolute -right-2 -top-2 w-10 h-10 bg-green-500 rounded-2xl flex items-center justify-center text-white shadow-lg border-4 border-white dark:border-slate-900">
                <Bot className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {isRtl ? 'مركز محادثات الواتساب' : 'WhatsApp Chat Center'}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 font-bold max-w-sm mx-auto">
                {isRtl 
                  ? 'اختر محادثة من القائمة الجانبية لبدء التواصل مع عملائك عبر الواتساب مباشرة.' 
                  : 'Select a conversation from the sidebar to start communicating with your customers directly via WhatsApp.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chats;
