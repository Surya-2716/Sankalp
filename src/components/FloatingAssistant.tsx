import React, { useState } from 'react';
import { Bot, Plus, Send, Sparkles, X } from 'lucide-react';
import { useSankalpStore } from '../store/useSankalpStore';
import { getTodayISO } from '../utils/dateUtils';

interface FloatingAssistantProps {
  isOpen: boolean;
  onToggle: () => void;
  onOpenFullView: () => void;
}

export const FloatingAssistant: React.FC<FloatingAssistantProps> = ({
  isOpen,
  onToggle,
  onOpenFullView,
}) => {
  const { state, sendTutorMessage, addTask } = useSankalpStore();
  const [input, setInput] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendTutorMessage(input);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {/* Slide-up AI Tutor Drawer */}
      {isOpen && (
        <div className="mb-3 w-[350px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#191635] border border-[#E4E6F5] dark:border-[#342E66] shadow-[0_18px_45px_rgba(27,23,64,0.22)] overflow-hidden flex flex-col">
          <div
            className="px-4 py-3 text-white flex items-center justify-between"
            style={{
              background: 'linear-gradient(135deg, #6D4AFF 0%, #8B5CF6 100%)',
            }}
          >
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-[0.875rem] font-bold leading-tight">Sankalp AI Guide</div>
                <div className="text-[0.6875rem] text-white/80">App Guide • Prompt Tasks</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenFullView}
                className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-semibold cursor-pointer"
              >
                Full View
              </button>
              <button
                type="button"
                onClick={onToggle}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close AI Tutor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3 space-y-2.5 max-h-[260px] overflow-y-auto bg-[#F8F9FE] dark:bg-[#14112B]">
            {state.chatHistory.slice(-6).map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[0.8125rem] whitespace-pre-line leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#6D4AFF] text-white rounded-br-xs'
                      : 'bg-white dark:bg-[#221D45] text-[#1B1740] dark:text-[#ECEAFF] border border-[#E8EAF7] dark:border-[#322C60] rounded-bl-xs'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.suggestedTasks && msg.suggestedTasks.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {msg.suggestedTasks.map((st, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          addTask({
                            title: st.title,
                            priority: st.priority,
                            projectId: st.projectId,
                            dueDate: getTodayISO(),
                            labels: ['Study'],
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#5B3DF5] text-[10.5px] font-semibold hover:bg-[#DDD6FE] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add: {st.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="px-3 pt-2 pb-1 flex flex-wrap gap-1 bg-white dark:bg-[#191635] border-t border-[#F0F1FA] dark:border-[#2A2550]">
            {[
              'Explain Dashboard',
              'What is Focus Timer?',
              'Add task Revise DSA tomorrow P1',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendTutorMessage(chip)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3F2FF] dark:bg-[#251F4F] text-[#6D4AFF] dark:text-[#C4B5FD] text-[10px] font-semibold hover:bg-[#E7E4FF] cursor-pointer"
              >
                <Sparkles className="w-2.5 h-2.5" />
                <span>{chip}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-1.5 p-2.5 bg-white dark:bg-[#191635]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask app guide or create task..."
              className="flex-1 px-3 py-1.5 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] text-xs text-[#1B1740] dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center hover:bg-[#5B3DF5] cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Compact prompt speech bubble + Floating Circular Robot Button */}
      <div className="flex items-end gap-2">
        {!isOpen && (
          <button
            type="button"
            onClick={onToggle}
            className="mb-8 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#221D45] text-[#1B1740] dark:text-white text-[0.75rem] font-semibold shadow-[0_6px_20px_rgba(27,23,64,0.14)] border border-[#E6E8F6] dark:border-[#342E66] hover:scale-105 transition-transform cursor-pointer whitespace-nowrap"
          >
            How can I help you?
          </button>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-label="Open AI Tutor Assistant"
          className="relative w-[54px] h-[54px] rounded-full bg-gradient-to-br from-[#7C5CFC] to-[#5B3DF5] text-white shadow-[0_10px_28px_rgba(109,74,255,0.48)] hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer"
        >
          <Bot className="w-7 h-7" />
          <span
            className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-[#22C55E] ring-2 ring-white dark:ring-[#191635]"
            aria-label="Online"
          />
        </button>
      </div>
    </div>
  );
};
