import React, { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import { ChatMessage, ChatSession } from '../types';
import * as API from '../services/apiService';
import { Send, Loader2, MessageSquare, Plus, Trash2, X } from '../components/Icons';
import { useToast } from '../components/Toast';

interface ChatViewProps {
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

const SUGGESTED_PROMPTS = [
  "📊 How much did I spend this month?",
  "🧾 What are my most expensive bills?",
  "🏷️ Show my spending breakdown by category",
  "💡 Give me recommendations to save money"
];

const ChatView: React.FC<ChatViewProps> = () => {
  const { showToast, showConfirm } = useToast();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const loadMessages = async (sessionId: number) => {
    setIsLoadingMessages(true);
    try {
      const res = await API.getChatSessionMessages(sessionId);
      setMessages(res.messages || []);
    } catch (error: any) {
      console.error('Failed to load session messages:', error);
      showToast(error.message || 'Failed to load messages', 'error');
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Mount lifecycle: load sessions and auto-select the latest if available
  useEffect(() => {
    const initSessions = async () => {
      setIsLoadingSessions(true);
      try {
        const list = await API.getChatSessions();
        setSessions(list);
        if (list && list.length > 0) {
          const latest = list[0];
          setCurrentSessionId(latest.id);
          await loadMessages(latest.id);
        } else {
          setCurrentSessionId(null);
          setMessages([]);
        }
      } catch (error: any) {
        console.error('Failed to fetch chat sessions:', error);
      } finally {
        setIsLoadingSessions(false);
      }
    };

    initSessions();
  }, []);

  const handleSelectSession = async (sessionId: number) => {
    if (sessionId === currentSessionId) {
      setIsDrawerOpen(false);
      return;
    }
    setCurrentSessionId(sessionId);
    setIsDrawerOpen(false);
    await loadMessages(sessionId);
  };

  const handleNewChat = () => {
    setCurrentSessionId(null);
    setMessages([]);
    setInput('');
    setIsDrawerOpen(false);
  };

  const handleDeleteSession = async (sessionId: number) => {
    const confirmed = await showConfirm({
      title: 'Delete Conversation',
      message: 'Are you sure you want to delete this chat session? This action cannot be undone.',
      confirmText: 'Delete',
      isDestructive: true
    });
    if (!confirmed) return;

    try {
      await API.deleteChatSession(sessionId);
      const updated = sessions.filter(s => s.id !== sessionId);
      setSessions(updated);
      showToast('Chat session deleted', 'info');

      if (currentSessionId === sessionId) {
        if (updated.length > 0) {
          setCurrentSessionId(updated[0].id);
          await loadMessages(updated[0].id);
        } else {
          setCurrentSessionId(null);
          setMessages([]);
        }
      }
    } catch (error: any) {
      console.error('Failed to delete chat session:', error);
      showToast(error.message || 'Failed to delete chat session', 'error');
    }
  };

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText ?? input).trim();
    if (!textToSend || isLoading) return;

    const tempUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: textToSend,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempUserMsg]);
    if (!messageText) setInput('');
    setIsLoading(true);

    try {
      const res = await API.chatWithAI(textToSend, currentSessionId || undefined);

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        content: res.response,
        created_at: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMsg]);

      const isNew = currentSessionId !== res.session_id;
      if (isNew) {
        setCurrentSessionId(res.session_id);
      }

      // Refresh sessions list
      const refreshedSessions = await API.getChatSessions();
      setSessions(refreshedSessions);
    } catch (error: any) {
      console.error('Chat error:', error);
      showToast(error.message || 'Failed to chat with AI', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] bg-slate-50 relative overflow-hidden">
      {/* Session Slide-over Drawer Backdrop */}
      {isDrawerOpen && (
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-xs z-40 transition-opacity"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      {/* Session Slide-over Drawer Panel */}
      <div
        className={`absolute inset-y-0 left-0 w-3/4 max-w-[280px] bg-white z-50 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out border-r border-slate-100 ${
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary-600" />
            <h2 className="font-bold text-slate-900 text-sm">Chat History</h2>
          </div>
          <button
            onClick={() => setIsDrawerOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer New Chat Button */}
        <div className="p-3 border-b border-slate-100">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Conversation</span>
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoadingSessions ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
              <span className="text-xs">Loading sessions...</span>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-10 px-4">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2 text-slate-400">
                <MessageSquare className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-slate-600">No chat history yet</p>
              <p className="text-[11px] text-slate-400 mt-1">Start a conversation to see it listed here.</p>
            </div>
          ) : (
            sessions.map((session) => {
              const isActive = session.id === currentSessionId;
              return (
                <div
                  key={session.id}
                  onClick={() => handleSelectSession(session.id)}
                  className={`group relative flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                    isActive
                      ? 'bg-blue-50 text-primary-600 border border-blue-200/80 font-medium'
                      : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="text-xs font-semibold truncate">
                      {session.title || 'New Chat'}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatDate(session.updated_at || session.created_at)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSession(session.id);
                    }}
                    className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Header */}
      <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="relative p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
            title="Chat History"
            aria-label="Open chat history"
          >
            <MessageSquare className="w-5 h-5 text-slate-700" />
            {sessions.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center shadow-xs">
                {sessions.length > 99 ? '99+' : sessions.length}
              </span>
            )}
          </button>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-tight">Financial Assistant</h1>
            <p className="text-[11px] text-slate-500 truncate max-w-[170px] sm:max-w-xs">
              {currentSession?.title || 'BillProds AI Assistant'}
            </p>
          </div>
        </div>

        <button
          onClick={handleNewChat}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-600 rounded-xl text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Messages or Empty Welcome State */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoadingMessages ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
            <span className="text-xs">Loading conversation...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-full py-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-primary-600 mb-3 shadow-xs">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-slate-900 mb-1">
              How can I help you today?
            </h2>
            <p className="text-xs text-slate-500 max-w-xs mb-6 leading-relaxed">
              Ask questions about your bills, spending habits, categories, or recent purchases.
            </p>

            <div className="w-full max-w-sm space-y-2">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-left pl-1">
                Suggested Prompts
              </p>
              {SUGGESTED_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(prompt)}
                  disabled={isLoading}
                  className="w-full text-left p-3 rounded-xl bg-white border border-slate-200/80 hover:border-primary-300 hover:bg-blue-50/40 text-xs text-slate-700 transition-all shadow-xs flex items-center justify-between group disabled:opacity-50"
                >
                  <span className="truncate">{prompt}</span>
                  <span className="text-slate-400 group-hover:text-primary-600 transition-colors text-xs font-bold ml-2">→</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'model' && (
                  <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center mr-2 flex-shrink-0 text-slate-600 shadow-xs">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                <div
                  className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-xs ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-none'
                      : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                  }`}
                >
                  {msg.role === 'model' ? (
                    <div className="[&>p]:mb-2 [&>p:last-child]:mb-0 [&>ul]:list-disc [&>ul]:pl-4 [&>ol]:list-decimal [&>ol]:pl-4 [&>strong]:font-bold [&>h3]:font-bold [&>h3]:mt-2 [&>h3]:mb-1">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="w-8 h-8 mr-2" />
                <div className="bg-white px-4 py-3 rounded-2xl rounded-bl-none border border-slate-100 shadow-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                  <span className="text-xs text-slate-400">Thinking...</span>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-100 pb-6">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Ask about your spending..."
            disabled={isLoading}
            className="w-full pl-5 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-full focus:ring-2 focus:ring-primary-500 outline-none text-slate-800 text-sm disabled:opacity-60"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-2 p-1.5 bg-primary-600 text-white rounded-full hover:bg-primary-700 disabled:opacity-50 disabled:hover:bg-primary-600 transition-colors"
            aria-label="Send message"
          >
            <Send size={20} className="ml-0.5" />
          </button>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-2">BillProds AI can make mistakes.</p>
      </div>
    </div>
  );
};

export default ChatView;