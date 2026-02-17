import React, { useState } from 'react';
import { LegoSet } from '../types';
import { getSetDetails } from '../services/bricklinkService';

interface SetSearchProps {
  onSetSelected: (set: LegoSet) => void;
}

const SetSearch: React.FC<SetSearchProps> = ({ onSetSelected }) => {
  const [setId, setSetId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setId.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      // Rebrickable also expects standard formatting or we can rely on service to fix it
      // Standard format is 10265-1
      const normalizedId = setId.includes('-') ? setId : `${setId}-1`;
      const setDetails = await getSetDetails(normalizedId);
      onSetSelected(setDetails);
    } catch (err: any) {
      console.error(err);
      const msg = err.message || 'Nieznany błąd';
      if (msg.includes('404')) {
         setError('Nie znaleziono zestawu. Sprawdź numer i upewnij się, że masz klucz API.');
      } else if (msg.includes('401') || msg.includes('403')) {
         setError('Błąd klucza API. Sprawdź ustawienia.');
      } else {
         setError('Wystąpił błąd połączenia. ' + msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl p-6 mt-10">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Znajdź Zestaw</h2>
        <p className="text-gray-500">Wpisz numer zestawu LEGO (np. 10265)</p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-4">
        <div className="relative">
          <input
            type="text"
            value={setId}
            onChange={(e) => setSetId(e.target.value)}
            placeholder="Numer zestawu..."
            className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-yellow-400 focus:outline-none transition-colors text-lg"
            autoFocus
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 px-6 text-white font-bold rounded-lg shadow-md transition-transform transform active:scale-95 ${
            loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Szukanie...
            </span>
          ) : (
            'Pobierz Inwentarz'
          )}
        </button>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-200">
            {error}
          </div>
        )}
      </form>
      
      <div className="mt-8 pt-6 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-400">
          Dane pobierane z serwisu <strong>Rebrickable</strong>. <br/>
          Wymagany darmowy klucz API w ustawieniach.
        </p>
      </div>
    </div>
  );
};

export default SetSearch;
