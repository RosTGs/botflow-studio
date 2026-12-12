import React, { useState, useEffect, useRef } from 'react';
import { Node, Edge } from 'reactflow';
type BotNodeData = {message: string; keyboard?: string[][]; media?: string; delay_seconds?: number; payment?: {title: string; amount: number; currency: string}};
import { findStartNode, executeStep } from '../services/botExecutor.mjs';
import { Send, RefreshCw, X, Image as ImageIcon, Smartphone } from 'lucide-react';

interface ChatPreviewProps {
  nodes: Node[];
  edges: Edge[];
  isOpen: boolean;
  onClose: () => void;
}

interface ChatSimulatorProps {
  nodes: Node[];
  edges: Edge[];
  isActive?: boolean;
  variant?: 'overlay' | 'embedded';
  title?: string;
  subtitle?: string;
  className?: string;
  maxDelayMs?: number;
  onClose?: () => void;
}

interface Message {
  id: number;
  text: string;
  sender: 'bot' | 'user';
  media?: string;
}

export const ChatSimulator: React.FC<ChatSimulatorProps> = ({
  nodes,
  edges,
  isActive = true,
  variant = 'embedded',
  title = 'Тест бота',
  subtitle = 'bot running locally',
  className = '',
  maxDelayMs,
  onClose,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [currentNodeData, setCurrentNodeData] = useState<BotNodeData | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isOverlay = variant === 'overlay';

  // Ref to track the actual current node ID for async callbacks (timers)
  // This prevents stale closure issues where the timeout sees the old state
  const currentNodeIdRef = useRef<string | null>(null);

  const generation = useRef(0);
  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Start Simulation
  const startSimulation = () => {
    generation.current++;
    setMessages([]);
    currentNodeIdRef.current = null;
    const startNode = findStartNode(nodes);
    if (startNode) {
      processNode(startNode.id, startNode.data);
    }
  };

  useEffect(() => {
    if (isActive) {
      startSimulation();
    }
    return () => { generation.current++; };
  }, [isActive, nodes, edges]);

  const processNode = (nodeId: string, data: BotNodeData) => {
    // Update both state (for UI) and ref (for logic)
    setCurrentNodeId(nodeId);
    currentNodeIdRef.current = nodeId;

    setCurrentNodeData(null); // Hide buttons while thinking
    setIsTyping(true);

    const rawDelay = (data.delay_seconds || 0) * 1000;
    const delay = typeof maxDelayMs === 'number' ? Math.min(rawDelay, maxDelayMs) : rawDelay;
    // Minimum visual delay for "typing" effect
    const visualDelay = Math.max(delay, 600);

    const run = generation.current;
    setTimeout(() => {
      if (generation.current !== run) return;
      setIsTyping(false);

      const newMsg: Message = {
        id: Date.now(),
        text: data.message || '',
        sender: 'bot',
        media: data.media
      };

      setMessages(prev => [...prev, newMsg]);
      setCurrentNodeData(data); // Show buttons after message appears

      // Check if this is an automatic transition node (no keyboard, but has edges)
      const hasKeyboard = data.keyboard && data.keyboard.length > 0;
      const hasPayment = Boolean(data.payment);
      if (!hasKeyboard && !hasPayment) {
          // Attempt auto-transition after a short read pause
          // We pass the nodeId explicitly to avoid any ambiguity, though ref would work too
          setTimeout(() => {
             // Only trigger if we are still on the same node (user hasn't somehow reset)
             if (generation.current === run && currentNodeIdRef.current === nodeId) {
                 handleAction('__auto__');
             }
          }, 1500); // 1.5s pause for reading
      }

    }, visualDelay);
  };

  const handleAction = (action: string) => {
    const activeNodeId = currentNodeIdRef.current;
    if (!activeNodeId) return;

    // If it's a manual user click, add their message
    if (action !== '__auto__') {
        const userMsg: Message = {
            id: Date.now(),
            text: action,
            sender: 'user'
        };
        setMessages(prev => [...prev, userMsg]);
    }

    const { nextNodeId, nodeData } = executeStep(activeNodeId, action, nodes, edges);

    if (nextNodeId && nodeData) {
      processNode(nextNodeId, nodeData);
    } else if (action !== '__auto__') {
       // End of flow or dead end
       // Optional: You could show a "Bot stopped" debug message here
    }
  };

  return (
    <div
      className={`${
        isOverlay
          ? 'lb-chat-preview fixed bottom-0 right-0 top-16 z-30 flex w-[400px] flex-col border-l shadow-2xl transition-transform duration-300 ease-in-out'
          : 'lb-chat-simulator flex h-full min-h-[520px] w-full flex-col overflow-hidden rounded-[28px] border border-[var(--lb-line)] bg-white/90 shadow-[0_24px_70px_rgba(29,40,48,0.12)]'
      } ${className}`}
    >
      {/* Header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--lb-line)] bg-[rgba(255,252,247,0.96)] px-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Smartphone size={20} className="text-[var(--lb-teal)]"/>
          <div className="flex flex-col">
            <span className="font-semibold text-sm">{title}</span>
            <span className="text-[10px] text-slate-500">{subtitle}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={startSimulation}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-[rgba(17,127,121,0.08)] hover:text-[var(--lb-teal)]"
            title="Перезапустить"
          >
            <RefreshCw size={18} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-[rgba(239,125,88,0.08)] hover:text-[var(--lb-coral)]"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div
        className="flex-1 space-y-4 overflow-y-auto bg-[rgba(255,248,240,0.9)] p-4 custom-scrollbar"
        style={{ backgroundImage: 'radial-gradient(rgba(214,206,195,0.9) 1px, transparent 1px)', backgroundSize: '20px 20px' }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${msg.sender === 'user' ? 'ml-auto items-end' : 'items-start'}`}
          >
            {msg.sender === 'bot' && (
               <span className="mb-1 ml-1 text-[10px] font-bold text-[var(--lb-teal)]">Bot</span>
            )}

            <div className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
              msg.sender === 'user'
                ? 'bg-[var(--lb-teal)] text-white rounded-br-sm'
                : 'rounded-bl-sm border border-[var(--lb-line)] bg-white text-slate-800'
            }`}>
              {msg.media && (
                <div className="mb-2 flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--lb-line)] bg-[var(--lb-bg-muted)]">
                   <div className="flex flex-col items-center gap-2 text-slate-500">
                      <ImageIcon size={24} />
                      <span className="text-xs truncate max-w-[150px]">{msg.media}</span>
                   </div>
                </div>
              )}
              {msg.text.split('\n').map((line, i) => (
                  <React.Fragment key={i}>
                      {line}
                      {i < msg.text.split('\n').length - 1 && <br />}
                  </React.Fragment>
              ))}
            </div>
            <span className="mt-1 px-1 text-[10px] text-slate-500">
              {new Date(msg.id).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}
            </span>
          </div>
        ))}

        {isTyping && (
          <div className="ml-2 flex items-center gap-2 text-xs text-slate-500 animate-pulse">
            <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0s' }}/>
            <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0.1s' }}/>
            <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0.2s' }}/>
            Typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Keyboard Area */}
      <div className="border-t border-[var(--lb-line)] bg-[rgba(255,252,247,0.96)] p-2 pb-6">
        {currentNodeData?.keyboard && currentNodeData.keyboard.length > 0 ? (
          <div className="flex flex-col gap-2">
            {currentNodeData.keyboard.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="grid w-full gap-2"
                style={{ gridTemplateColumns: `repeat(${Math.max(row.length, 1)}, minmax(0, 1fr))` }}
              >
                {row.map((btn, btnIdx) => (
                  <button
                    key={`${rowIdx}-${btnIdx}`}
                    onClick={() => handleAction(btn)}
                    className="min-w-0 rounded-xl border border-[var(--lb-line)] bg-white px-3 py-3 text-sm font-medium leading-snug text-slate-800 transition-all hover:border-[rgba(17,127,121,0.28)] hover:bg-[rgba(17,127,121,0.06)] whitespace-normal break-words"
                  >
                    {btn}
                  </button>
                ))}
              </div>
            ))}
          </div>
        ) : currentNodeData?.payment ? (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[rgba(185,107,59,0.18)] bg-[rgba(185,107,59,0.08)] p-4 text-sm text-slate-700">
              <div className="font-semibold text-slate-900">
                {currentNodeData.payment.title || 'Платёж'}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Песочница · {currentNodeData.payment.amount} {currentNodeData.payment.currency}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleAction('__payment:paid__')}
                className="rounded-xl border border-[rgba(17,127,121,0.2)] bg-[rgba(17,127,121,0.08)] px-3 py-3 text-sm font-medium text-[var(--lb-teal-strong)]"
              >
                Оплачено
              </button>
              <button
                onClick={() => handleAction('__payment:pending__')}
                className="rounded-xl border border-[rgba(200,144,51,0.2)] bg-[rgba(200,144,51,0.08)] px-3 py-3 text-sm font-medium text-[#8a6320]"
              >
                Ожидается
              </button>
              <button
                onClick={() => handleAction('__payment:failed__')}
                className="rounded-xl border border-[rgba(239,125,88,0.2)] bg-[rgba(239,125,88,0.08)] px-3 py-3 text-sm font-medium text-[var(--lb-coral-strong)]"
              >
                Не прошло
              </button>
            </div>
          </div>
        ) : (
           <div className="flex items-center rounded-full border border-[var(--lb-line)] bg-white/80 px-4 py-2 opacity-50">
               <input disabled placeholder="Сообщение..." className="w-full cursor-not-allowed bg-transparent text-sm text-slate-500 outline-none"/>
               <Send size={18} className="text-slate-400"/>
           </div>
        )}
      </div>
    </div>
  );
};

export const ChatPreview: React.FC<ChatPreviewProps> = ({ nodes, edges, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <ChatSimulator
      edges={edges}
      isActive={isOpen}
      nodes={nodes}
      onClose={onClose}
      variant="overlay"
    />
  );
};
