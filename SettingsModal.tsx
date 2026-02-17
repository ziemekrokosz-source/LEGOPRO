import React, { useState, useEffect } from 'react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      setApiKey(localStorage.getItem('REBRICKABLE_API_KEY') || '');
    }
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('REBRICKABLE_API_KEY', apiKey);
    onClose();
    window.location.reload(); 
  };

  const handleClear = () => {
    localStorage.removeItem('REBRICKABLE_API_KEY');
    setApiKey('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up">
        <div className="bg-gray-800 p-4 flex justify-between items-center">
          <h3 className="text-white font-bold text-lg">Ustawienia Rebrickable API</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            Aplikacja korzysta z darmowego <strong>Rebrickable API</strong>.
            <br />
            1. Zarejestruj się na <a href="https://rebrickable.com/api/" target="_blank" className="text-blue-600 underline">rebrickable.com/api</a>.
            <br />
            2. Wygeneruj klucz i wklej go poniżej.
          </p>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">API Key</label>
            <input 
              type="text" 
              value={apiKey} 
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="np. 1234567890abcdef..."
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button 
              onClick={handleClear}
              className="px-4 py-2 text-red-600 border border-red-200 rounded hover:bg-red-50 text-sm"
            >
              Wyczyść
            </button>
            <button 
              onClick={handleSave}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-bold"
            >
              Zapisz i Przeładuj
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
