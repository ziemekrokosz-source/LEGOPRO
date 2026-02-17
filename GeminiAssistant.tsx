import React, { useState } from 'react';
import { askGeminiSortingAdvice } from '../services/geminiService';
import { LegoSet } from '../types';

interface GeminiAssistantProps {
  currentSet?: LegoSet;
}

const GeminiAssistant: React.FC<GeminiAssistantProps> = ({ currentSet }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResponse(null);
    const answer = await askGeminiSortingAdvice(query, currentSet?.name);
    setResponse(answer || "Błąd komunikacji z AI.");
    setLoading(false);
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex flex-col items-end transition-all duration-300 ${isOpen ? 'w-80 md:w-96' : 'w-auto'}`}>
      
      {/* Chat Window */}
      {isOpen && (
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 mb-4 w-full overflow-hidden flex flex-col animate-fade-in-up" style={{maxHeight: '400px'}}>
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 text-white flex justify-between items-center">
            <h3 className="font-bold flex items-center gap-2">
              <span>🤖</span> Asystent Segregacji
            </h3>
            <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 rounded-full p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
          
          <div className="p-4 overflow-y-auto flex-1 bg-gray-50 min-h-[150px]">
             {!response && !loading && (
               <p className="text-gray-500 text-sm italic text-center mt-4">
                 Zapytaj mnie jak posortować te klocki lub co to za dziwna część!
               </p>
             )}
             
             {loading && (
               <div className="flex justify-center items-center h-full">
                 <div className="animate-pulse flex space-x-2">
                    <div className="h-2 w-2 bg-purple-400 rounded-full"></div>
                    <div className="h-2 w-2 bg-purple-400 rounded-full"></div>
                    <div className="h-2 w-2 bg-purple-400 rounded-full"></div>
                 </div>
               </div>
             )}

             {response && (
               <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 text-sm text-gray-800 leading-relaxed">
                 {response}
               </div>
             )}
          </div>

          <form onSubmit={handleAsk} className="p-3 bg-white border-t border-gray-100 flex gap-2">
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Zadaj pytanie..."
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button 
              type="submit"
              disabled={loading}
              className="bg-purple-600 text-white p-2 rounded-md hover:bg-purple-700 disabled:opacity-50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Toggle Button */}
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-full p-4 shadow-lg transition-transform hover:scale-110 flex items-center gap-2"
        >
          <span className="text-xl">✨</span>
          <span className="font-semibold hidden md:block">AI Pomoc</span>
        </button>
      )}
    </div>
  );
};

export default GeminiAssistant;
