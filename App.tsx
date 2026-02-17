import React, { useState, useMemo, useEffect } from 'react';
import { LegoSet, InventoryPart, AppView, LocalInventoryState, ViewMode } from './types';
import { getSetInventory } from './services/bricklinkService';
import SetSearch from './components/SetSearch';
import InventoryItem from './components/InventoryItem';
import GeminiAssistant from './components/GeminiAssistant';
import SettingsModal from './components/SettingsModal';

// Local Storage Keys
const STORAGE_KEYS = {
  ACTIVE_SETS: 'LEGO_APP_ACTIVE_SETS',
  INVENTORIES: 'LEGO_APP_INVENTORIES',
  FOUND_STATE: 'LEGO_APP_FOUND_STATE',
  ACTIVE_SET_ID: 'LEGO_APP_ACTIVE_SET_ID'
};

const App: React.FC = () => {
  // Helper to load initial state from LocalStorage safely
  const loadFromStorage = <T,>(key: string, fallback: T): T => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch (e) {
      console.error(`Error loading ${key} from storage`, e);
      return fallback;
    }
  };

  // List of active sets metadata (Persisted)
  const [activeSets, setActiveSets] = useState<LegoSet[]>(() => 
    loadFromStorage(STORAGE_KEYS.ACTIVE_SETS, [])
  );
  
  // ID of the currently viewed set (Persisted)
  const [activeSetId, setActiveSetId] = useState<string | null>(() => 
    loadFromStorage(STORAGE_KEYS.ACTIVE_SET_ID, null)
  );

  // Inventories mapped by set ID. Record<setNo, InventoryPart[]> (Persisted)
  const [setInventories, setSetInventories] = useState<Record<string, InventoryPart[]>>(() => 
    loadFromStorage(STORAGE_KEYS.INVENTORIES, {})
  );
  
  // State for counting found parts (Persisted)
  const [foundState, setFoundState] = useState<LocalInventoryState>(() => 
    loadFromStorage(STORAGE_KEYS.FOUND_STATE, {})
  );

  // View state - auto-detect: if we have sets, go to inventory, else search
  const [currentView, setCurrentView] = useState<AppView>(() => 
    loadFromStorage(STORAGE_KEYS.ACTIVE_SETS, []).length > 0 ? AppView.INVENTORY : AppView.SEARCH
  );

  const [loadingInventory, setLoadingInventory] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // View options (Transient)
  const [viewMode, setViewMode] = useState<ViewMode>('large');
  const [filterMode, setFilterMode] = useState<'ALL' | 'MISSING' | 'FOUND'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // --- PERSISTENCE & SAFETY EFFECT ---
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_SETS, JSON.stringify(activeSets));
    localStorage.setItem(STORAGE_KEYS.INVENTORIES, JSON.stringify(setInventories));
    localStorage.setItem(STORAGE_KEYS.FOUND_STATE, JSON.stringify(foundState));

    if (activeSetId) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SET_ID, JSON.stringify(activeSetId));
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SET_ID);
    }

    if (activeSets.length > 0 && !activeSetId) {
      setActiveSetId(activeSets[0].no);
    } else if (activeSets.length > 0 && activeSetId && !activeSets.find(s => s.no === activeSetId)) {
      setActiveSetId(activeSets[0].no);
    } else if (activeSets.length === 0) {
      if (activeSetId) setActiveSetId(null);
      if (currentView !== AppView.SEARCH) setCurrentView(AppView.SEARCH);
    }
  }, [activeSets, setInventories, foundState, activeSetId, currentView]);

  const handleSetSelected = async (set: LegoSet) => {
    if (activeSets.some(s => s.no === set.no)) {
      alert("Ten zestaw jest już na liście!");
      setActiveSetId(set.no); 
      setCurrentView(AppView.INVENTORY);
      return;
    }

    setLoadingInventory(true);
    try {
      const parts = await getSetInventory(set.no);
      setSetInventories(prev => ({ ...prev, [set.no]: parts }));
      setActiveSets(prev => [...prev, set]);
      setActiveSetId(set.no);
      setCurrentView(AppView.INVENTORY);
    } catch (error) {
      console.error("Failed to load inventory", error);
      alert("Wystąpił błąd podczas pobierania listy klocków. Sprawdź klucz API.");
    } finally {
      setLoadingInventory(false);
    }
  };

  const getPartKey = (setNo: string, part: InventoryPart) => {
    return `${setNo}__${part.item.no}-${part.color_id}`;
  };

  const handleUpdateCount = (part: InventoryPart, diff: number) => {
    if (!activeSetId) return;
    const key = getPartKey(activeSetId, part);
    setFoundState(prev => {
      const current = prev[key] || 0;
      const next = Math.max(0, Math.min(part.quantity, current + diff));
      return { ...prev, [key]: next };
    });
  };

  const handleMaxCount = (part: InventoryPart) => {
    if (!activeSetId) return;
    const key = getPartKey(activeSetId, part);
    setFoundState(prev => ({ ...prev, [key]: part.quantity }));
  };

  const resetAll = () => {
    if (window.confirm("Czy na pewno chcesz usunąć WSZYSTKIE zestawy? Postęp zostanie utracony.")) {
      setActiveSets([]);
      setSetInventories({});
      setFoundState({});
      setActiveSetId(null);
      setCurrentView(AppView.SEARCH);
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SETS);
      localStorage.removeItem(STORAGE_KEYS.INVENTORIES);
      localStorage.removeItem(STORAGE_KEYS.FOUND_STATE);
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SET_ID);
    }
  };

  const removeSet = (e: React.MouseEvent, setNo: string) => {
    e.stopPropagation();
    if (!window.confirm(`Czy na pewno chcesz usunąć zestaw ${setNo}?`)) return;

    const updatedSets = activeSets.filter(s => s.no !== setNo);
    setActiveSets(updatedSets);
    
    setSetInventories(prev => {
      const next = { ...prev };
      delete next[setNo];
      return next;
    });
    
    setFoundState(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(key => {
        if (key.startsWith(`${setNo}__`)) delete next[key];
      });
      return next;
    });

    if (activeSetId === setNo) {
      if (updatedSets.length > 0) {
        setActiveSetId(updatedSets[0].no);
      } else {
        setActiveSetId(null);
        setCurrentView(AppView.SEARCH);
      }
    }
  };

  const handleAddAnotherSet = () => {
    setCurrentView(AppView.SEARCH);
  };

  const getSetStats = (setNo: string) => {
    const parts = setInventories[setNo] || [];
    let totalPieces = 0;
    let foundPieces = 0;
    parts.forEach(part => {
      totalPieces += part.quantity;
      const key = getPartKey(setNo, part);
      foundPieces += (foundState[key] || 0);
    });
    const percent = totalPieces === 0 ? 0 : Math.round((foundPieces / totalPieces) * 100);
    return { foundPieces, totalPieces, percent };
  };

  const currentStats = useMemo(() => {
    if (!activeSetId || !setInventories[activeSetId]) {
      return { totalPieces: 0, foundPieces: 0, totalLots: 0, completedLots: 0, percent: 0 };
    }
    const currentInventory = setInventories[activeSetId];
    let totalPieces = 0;
    let foundPieces = 0;
    let totalLots = currentInventory.length;
    let completedLots = 0;

    currentInventory.forEach(part => {
      totalPieces += part.quantity;
      const key = getPartKey(activeSetId, part);
      const found = foundState[key] || 0;
      foundPieces += found;
      if (found >= part.quantity) completedLots++;
    });

    const percent = totalPieces === 0 ? 0 : Math.round((foundPieces / totalPieces) * 100);
    return { totalPieces, foundPieces, totalLots, completedLots, percent };
  }, [activeSetId, setInventories, foundState]);

  const globalProgress = useMemo(() => {
    let grandTotal = 0;
    let grandFound = 0;
    activeSets.forEach(set => {
      const stats = getSetStats(set.no);
      grandTotal += stats.totalPieces;
      grandFound += stats.foundPieces;
    });
    return grandTotal === 0 ? 0 : Math.round((grandFound / grandTotal) * 100);
  }, [activeSets, setInventories, foundState]);

  // Filter Logic
  const filteredInventory = useMemo(() => {
    if (!activeSetId || !setInventories[activeSetId]) return [];
    
    // 1. Filter
    const filtered = setInventories[activeSetId].filter(part => {
      const key = getPartKey(activeSetId, part);
      const found = foundState[key] || 0;
      const isComplete = found >= part.quantity;

      if (filterMode === 'MISSING' && isComplete) return false;
      if (filterMode === 'FOUND' && !isComplete) return false;

      if (searchQuery) {
          const q = searchQuery.toLowerCase();
          return part.item.name.toLowerCase().includes(q) || 
                 part.item.no.toLowerCase().includes(q) ||
                 part.color_name.toLowerCase().includes(q);
      }
      return true;
    });

    // 2. Sort by Color Name, then by Part Name (as a fallback within groups)
    return filtered.sort((a, b) => {
      const colorCompare = a.color_name.localeCompare(b.color_name);
      if (colorCompare !== 0) return colorCompare;
      return a.item.name.localeCompare(b.item.name);
    });
  }, [activeSetId, setInventories, foundState, filterMode, searchQuery]);

  // Group by Color Logic
  const inventoryGroups = useMemo(() => {
    if (filteredInventory.length === 0) return {};
    
    return filteredInventory.reduce((groups, part) => {
      const colorKey = part.color_name;
      if (!groups[colorKey]) {
        groups[colorKey] = {
          parts: [],
          rgb: part.color_rgb
        };
      }
      groups[colorKey].parts.push(part);
      return groups;
    }, {} as Record<string, { parts: InventoryPart[], rgb?: string }>);
  }, [filteredInventory]);

  const sortedGroupKeys = useMemo(() => {
     return Object.keys(inventoryGroups).sort((a, b) => a.localeCompare(b));
  }, [inventoryGroups]);

  const gridClasses = useMemo(() => {
    switch (viewMode) {
      case 'list':
        return 'flex flex-col gap-3';
      case 'compact':
        return 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4';
      case 'large':
      default:
        return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6';
    }
  }, [viewMode]);

  const activeSetData = activeSets.find(s => s.no === activeSetId);
  const currentSetNameForAI = activeSetData ? activeSetData.name : activeSets.map(s => s.name).join(', ');

  return (
    <div className="min-h-screen pb-20 bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => activeSets.length === 0 && setCurrentView(AppView.SEARCH)}>
            <div className="w-10 h-10 bg-red-600 rounded-md shadow-sm flex items-center justify-center text-white font-extrabold text-xl">L</div>
            <h1 className="text-2xl font-bold text-gray-800 tracking-tight hidden sm:block">LegoSort Mistrz</h1>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight sm:hidden">LegoSort</h1>
          </div>
          <div className="flex items-center gap-4">
            {activeSets.length > 0 && (
              <button onClick={resetAll} className="text-sm font-medium text-gray-500 hover:text-red-600 transition-colors">
                Wyczyść wszystko
              </button>
            )}
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
              title="Ustawienia API"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
        
        {activeSets.length > 0 && (
          <div className="h-2 w-full bg-gray-100" title={`Całkowity postęp: ${globalProgress}%`}>
            <div 
              className="h-full bg-gradient-to-r from-yellow-400 to-red-500 transition-all duration-500"
              style={{ width: `${globalProgress}%` }}
            ></div>
          </div>
        )}
      </header>

      <main className="max-w-[1600px] mx-auto px-4 py-8">
        {currentView === AppView.SEARCH && (
          <div className="animate-fade-in">
             {activeSets.length > 0 && (
               <div className="mb-6">
                 <button 
                   onClick={() => setCurrentView(AppView.INVENTORY)}
                   className="flex items-center text-blue-600 hover:text-blue-800 font-semibold"
                 >
                   <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                   Powrót do Inwentarza ({activeSets.length} zestawów)
                 </button>
               </div>
             )}
            <SetSearch onSetSelected={handleSetSelected} />
          </div>
        )}

        {currentView === AppView.INVENTORY && activeSets.length > 0 && (
          <div className="animate-fade-in">
            {/* Set Selection Tabs */}
            <div className="mb-6 overflow-x-auto pb-2">
              <div className="flex gap-4">
                 <button 
                   onClick={handleAddAnotherSet}
                   className="flex-shrink-0 bg-gray-800 text-white hover:bg-gray-700 px-4 rounded-xl font-bold text-sm shadow-md transition-colors flex flex-col items-center justify-center w-24 border-2 border-transparent"
                 >
                   <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                   Dodaj
                 </button>

                 {activeSets.map(set => {
                   const isActive = set.no === activeSetId;
                   const stats = getSetStats(set.no);
                   const isCompleted = stats.percent === 100;
                   
                   return (
                      <div 
                        key={set.no} 
                        onClick={() => setActiveSetId(set.no)}
                        className={`
                          group flex-shrink-0 w-48 relative cursor-pointer transition-all duration-200 rounded-xl border-2 overflow-hidden flex flex-col
                          ${isActive 
                            ? 'bg-white border-blue-500 shadow-lg scale-100' 
                            : 'bg-white border-gray-200 hover:border-blue-300 opacity-80 hover:opacity-100'
                          }
                        `}
                      >
                        <div className="p-3 flex items-center gap-3">
                          <img src={set.imageUrl} alt={set.name} className="w-12 h-12 object-contain" />
                          <div className="flex-1 min-w-0 text-left">
                            <div className="text-xs text-gray-500 font-mono">#{set.no}</div>
                            <div className={`text-sm font-bold truncate leading-tight ${isActive ? 'text-blue-900' : 'text-gray-700'}`}>
                              {set.name}
                            </div>
                          </div>
                        </div>

                        <div className="h-1.5 bg-gray-100 w-full mt-auto">
                          <div 
                             className={`h-full ${isCompleted ? 'bg-green-500' : (isActive ? 'bg-blue-500' : 'bg-gray-400')}`} 
                             style={{width: `${stats.percent}%`}}
                          />
                        </div>

                        <button 
                          onClick={(e) => removeSet(e, set.no)}
                          className={`
                            absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full transition-all duration-200 z-20 shadow-sm
                            ${isActive 
                              ? 'bg-red-100 text-red-500 hover:bg-red-600 hover:text-white' 
                              : 'bg-gray-100 text-gray-400 hover:bg-red-500 hover:text-white' 
                            }
                          `}
                          title="Usuń zestaw"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                   );
                 })}
              </div>
            </div>

            {/* Current Set Dashboard */}
            {activeSetData && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-8 border-l-4 border-l-blue-500">
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-3xl font-extrabold text-gray-800 mb-2">
                            {activeSetData.name} <span className="text-lg font-normal text-gray-400">#{activeSetData.no}</span>
                            </h2>
                            <p className="text-gray-500">Sortujesz klocki tylko dla tego zestawu. Inne zestawy czekają w zakładkach powyżej.</p>
                        </div>
                         <button 
                            onClick={(e) => removeSet(e, activeSetData.no)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                            title="Usuń ten zestaw trwale"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            Usuń zestaw
                        </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-6 text-center border-t md:border-t-0 md:border-l border-gray-100 pt-6 md:pt-0 md:pl-8 min-w-[300px]">
                    <div>
                      <div className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">Postęp</div>
                      <div className={`text-3xl font-black ${currentStats.percent === 100 ? 'text-green-600' : 'text-blue-600'}`}>{currentStats.percent}%</div>
                    </div>
                    <div>
                       <div className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">Części</div>
                       <div className="text-3xl font-black text-gray-700">{currentStats.foundPieces}<span className="text-lg text-gray-400 font-medium">/{currentStats.totalPieces}</span></div>
                    </div>
                    <div>
                       <div className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">Rodzaje</div>
                       <div className="text-3xl font-black text-gray-700">{currentStats.completedLots}<span className="text-lg text-gray-400 font-medium">/{currentStats.totalLots}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Controls Toolbar */}
            <div className="flex flex-col xl:flex-row gap-4 mb-8 sticky top-[76px] z-10 bg-gray-50/95 backdrop-blur-sm pb-4 pt-2 border-b border-gray-200/50">
               <div className="relative flex-1">
                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                   <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                     <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                   </svg>
                 </div>
                 <input 
                   type="text" 
                   placeholder={`Szukaj w ${activeSetData?.name || 'zestawie'}...`} 
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                   className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                 />
               </div>
               
               <div className="flex gap-4 overflow-x-auto pb-1 xl:pb-0">
                  <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 p-1 flex-shrink-0">
                    <button onClick={() => setFilterMode('ALL')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${filterMode === 'ALL' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}>Wszystkie</button>
                    <button onClick={() => setFilterMode('MISSING')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${filterMode === 'MISSING' ? 'bg-yellow-400 text-yellow-900 shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}>Braki</button>
                    <button onClick={() => setFilterMode('FOUND')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${filterMode === 'FOUND' ? 'bg-green-500 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}>Gotowe</button>
                  </div>

                  <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 p-1 flex-shrink-0">
                    <button onClick={() => setViewMode('large')} className={`p-1.5 rounded-md transition-all ${viewMode === 'large' ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-50'}`}><svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg></button>
                    <button onClick={() => setViewMode('compact')} className={`p-1.5 rounded-md transition-all ${viewMode === 'compact' ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-50'}`}><svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 6h1M9 16h1M19 6h1M19 16h1" /></svg></button>
                    <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-50'}`}><svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg></button>
                  </div>
               </div>
            </div>

            {/* Render Groups */}
            <div className="space-y-8">
              {filteredInventory.length > 0 ? (
                sortedGroupKeys.map(colorName => {
                  const group = inventoryGroups[colorName];
                  return (
                    <div key={colorName} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                       <div className="flex items-center gap-3 mb-4 pb-2 border-b border-gray-100">
                         <div 
                           className="w-6 h-6 rounded-full shadow-inner border border-black/10" 
                           style={{ backgroundColor: group.rgb ? `#${group.rgb}` : '#ccc' }}
                         />
                         <h3 className="text-xl font-bold text-gray-800">{colorName}</h3>
                         <span className="text-sm font-medium text-gray-400 bg-gray-50 px-2 py-1 rounded-md">
                           {group.parts.length} elementów
                         </span>
                       </div>
                       
                       <div className={gridClasses}>
                         {group.parts.map(part => (
                            <InventoryItem 
                              key={`${activeSetId}-${part.item.no}-${part.color_id}`}
                              part={part}
                              foundCount={foundState[getPartKey(activeSetId!, part)] || 0}
                              onUpdateCount={(diff) => handleUpdateCount(part, diff)}
                              onMaxCount={() => handleMaxCount(part)}
                              viewMode={viewMode}
                            />
                         ))}
                       </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full py-16 text-center text-gray-500 bg-white rounded-2xl border-2 border-dashed border-gray-300 flex flex-col items-center">
                  <svg className="h-12 w-12 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p className="text-lg font-medium">Nie znaleziono klocków pasujących do filtrów w tym zestawie.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

      {/* Floating Action Button for Gemini */}
      <GeminiAssistant currentSet={activeSetData ? { ...activeSetData, name: currentSetNameForAI || '' } : undefined} />
    </div>
  );
};

export default App;