import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, MessageSquare, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { sendChatMessage } from "../../api/analyzeContract";
import "./ChatSidebar.css";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatSidebarProps {
  sessionId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ChatSidebar({ sessionId, isOpen, onClose }: ChatSidebarProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hi! Ask me any questions about the analyzed contract." }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsTyping(true);

    try {
      const answer = await sendChatMessage(sessionId, userMessage);
      setMessages(prev => [...prev, { role: "assistant", content: answer }]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to get answer";
      setMessages(prev => [...prev, { role: "assistant", content: `Error: ${message}` }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="chat-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="chat-sidebar glass-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
          >
            <div className="chat-header">
              <div className="chat-title">
                <MessageSquare size={18} />
                <h3>Contract Lens Chat</h3>
              </div>
              <button onClick={onClose} className="chat-close-btn" aria-label="Close Chat">
                <X size={20} />
              </button>
            </div>

            <div className="chat-messages">
              {messages.map((msg, i) => (
                <div key={i} className={`chat-bubble-container ${msg.role === "user" ? "user" : "assistant"}`}>
                  <div className={`chat-bubble ${msg.role}`}>
                    {msg.role === "assistant" ? <ReactMarkdown>{msg.content}</ReactMarkdown> : msg.content}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="chat-bubble-container assistant">
                  <div className="chat-bubble assistant typing">
                    <Loader2 size={16} className="animate-spin" />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-area">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSend()}
                placeholder="Ask about governing law, term..."
                className="chat-input"
                disabled={isTyping}
              />
              <button onClick={handleSend} disabled={!input.trim() || isTyping} className="chat-send-btn">
                <Send size={18} />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
