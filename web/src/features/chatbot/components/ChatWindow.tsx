import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Send,
  X,
  Minus,
  RotateCcw,
  Bot,
  AlertCircle,
  Wrench,
  Compass,
  CreditCard,
  HeartHandshake,
} from 'lucide-react';
import type { ChatbotMessage, ChatbotMode, MaintenanceDraft } from '../chatbot.types';
import { ChatPropertyCard } from './ChatPropertyCard';
import { ChatMaintenanceCard } from './ChatMaintenanceCard';
import { ChatMessageDraftCard } from './ChatMessageDraftCard';

interface ChatWindowProps {
  messages: ChatbotMessage[];
  currentMode: ChatbotMode;
  loading: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onSelectProperty: (propertyId: string) => void;
  onSubmitMaintenance: (draft: MaintenanceDraft) => Promise<void>;
  userName?: string;
  isTenant?: boolean;
}

const MODE_CONFIG: Record<
  ChatbotMode,
  { label: string; icon: React.ElementType; bg: string; text: string }
> = {
  discovery: {
    label: 'Property discovery',
    icon: Compass,
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
  },
  tenant_support: {
    label: 'Tenant support',
    icon: HeartHandshake,
    bg: 'bg-emerald-50 border-emerald-200',
    text: 'text-emerald-800',
  },
  maintenance: {
    label: 'Maintenance assistant',
    icon: Wrench,
    bg: 'bg-amber-50 border-amber-200',
    text: 'text-amber-800',
  },
  financial: {
    label: 'Rent and payments',
    icon: CreditCard,
    bg: 'bg-slate-100 border-slate-200',
    text: 'text-slate-700',
  },
  general: {
    label: 'RentHub assistant',
    icon: Bot,
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
  },
};

export function ChatWindow({
  messages,
  currentMode,
  loading,
  error,
  onSendMessage,
  onResetChat,
  onClose,
  onMinimize,
  onSelectProperty,
  onSubmitMaintenance,
  userName,
  isTenant,
}: ChatWindowProps) {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed || loading) return;
    onSendMessage(trimmed);
    setInputText('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const activeModeConfig = MODE_CONFIG[currentMode] || MODE_CONFIG.general;
  const ModeIcon = activeModeConfig.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 15 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 15 }}
      transition={{ duration: 0.2 }}
      className="fixed bottom-20 right-4 z-50 flex h-[600px] max-h-[85vh] w-[92vw] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white font-sans shadow-2xl sm:right-6 sm:w-[420px]"
    >
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#0B1B2B] text-white">
            <Bot className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-heading text-sm font-bold leading-tight text-[#0B1B2B]">
              RentHub Assistant
            </h3>
            <div className="mt-0.5 flex items-center gap-1">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${activeModeConfig.bg} ${activeModeConfig.text}`}
              >
                <ModeIcon className="h-3 w-3" aria-hidden="true" />
                <span>{activeModeConfig.label}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-0.5 text-slate-500">
          <button
            type="button"
            onClick={onResetChat}
            aria-label="Start a new conversation"
            title="Start a new conversation"
            className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize assistant"
            title="Minimize"
            className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            title="Close"
            className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* ── Message Area ──────────────────────────────────── */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          const suggestedPrompts = msg.metadata?.suggestedPrompts;
          const properties = msg.metadata?.properties;
          const maintenanceDraft = msg.metadata?.maintenanceDraft;
          const messageDraft = msg.metadata?.messageDraft;

          return (
            <div
              key={msg.id || index}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-start gap-2 max-w-[88%]">
                {!isUser && (
                  <div className="w-6 h-6 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`p-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-br-xs shadow-xs'
                      : 'bg-white text-slate-800 border border-slate-200/90 rounded-bl-xs shadow-xs'
                  }`}
                >
                  {msg.content}
                </div>
              </div>

              {/* Rich embedded items for Assistant */}
              {!isUser && (
                <div className="w-full pl-8 mt-1 space-y-2">
                  {/* Maintenance Draft Card */}
                  {maintenanceDraft && (
                    <ChatMaintenanceCard
                      draft={maintenanceDraft}
                      onSubmitTicket={onSubmitMaintenance}
                      isSubmitted={msg.metadata?.ticketCreated}
                      ticketId={msg.metadata?.ticketId}
                    />
                  )}

                  {/* Landlord Message Draft Card */}
                  {messageDraft && <ChatMessageDraftCard draft={messageDraft} />}

                  {/* Property Recommendation Carousel / List */}
                  {properties && properties.length > 0 && (
                    <div className="py-1">
                      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                        {properties.map((prop) => (
                          <ChatPropertyCard
                            key={prop.id}
                            property={prop}
                            onSelectProperty={onSelectProperty}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggested Prompts */}
                  {suggestedPrompts && suggestedPrompts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {suggestedPrompts.map((prompt, pIdx) => (
                        <button
                          key={pIdx}
                          type="button"
                          onClick={() => onSendMessage(prompt)}
                          className="min-h-9 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 shadow-xs transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {loading && (
          <div className="flex items-center gap-2 text-slate-500 pl-1">
            <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-bl-xs shadow-2xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" />
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}

        {/* Error notice */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Footer / Input ────────────────────────────────── */}
      <div className="p-3 bg-white border-t border-slate-200/90 shrink-0">
        <div className="relative flex items-end gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
          <textarea
            ref={inputRef}
            rows={1}
            value={inputText}
            onChange={handleTextareaInput}
            onKeyDown={handleKeyDown}
            placeholder={
              isTenant
                ? `${userName ? userName.split(' ')[0] + ': ' : ''}Ask about your rent, report maintenance, or find properties...`
                : `${userName ? userName.split(' ')[0] + ': ' : ''}Describe your ideal rental (e.g., 2 BHK in Baneshwor under 25k)...`
            }
            className="flex-1 bg-transparent border-0 outline-none resize-none text-xs sm:text-[13px] text-slate-800 placeholder-slate-500 px-2 py-1 max-h-[100px] leading-relaxed"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputText.trim() || loading}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-40 disabled:hover:bg-blue-700"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-500">
          <span>RentHub assistant</span>
          <span>For urgent danger, dial 100 or 101</span>
        </div>
      </div>
    </motion.div>
  );
}
