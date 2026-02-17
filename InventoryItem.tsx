import React from 'react';
import { InventoryPart, ViewMode } from '../types';

interface InventoryItemProps {
  part: InventoryPart;
  foundCount: number;
  onUpdateCount: (diff: number) => void;
  onMaxCount: () => void;
  viewMode: ViewMode;
}

const InventoryItem: React.FC<InventoryItemProps> = ({ part, foundCount, onUpdateCount, onMaxCount, viewMode }) => {
  const isComplete = foundCount >= part.quantity;
  const percentage = Math.min(100, (foundCount / part.quantity) * 100);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = 'https://via.placeholder.com/150?text=?';
  };

  // --- LIST VIEW LAYOUT ---
  if (viewMode === 'list') {
    return (
      <div className={`flex items-center gap-4 p-3 bg-white rounded-lg border shadow-sm transition-all duration-200 ${isComplete ? 'border-green-400 bg-green-50' : 'border-gray-200 hover:border-blue-300'}`}>
        {/* Small Image */}
        <div className="w-16 h-16 flex-shrink-0 bg-gray-50 rounded border border-gray-100 flex items-center justify-center relative">
          <img 
            src={part.item.thumbnail_url || part.item.image_url} 
            alt={part.item.name} 
            className="max-h-14 max-w-14 object-contain"
            onError={handleImageError}
          />
          {isComplete && (
            <div className="absolute -top-2 -right-2 bg-green-500 text-white p-1 rounded-full shadow-sm">
              <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <h4 className="text-sm font-bold text-gray-800 truncate" title={part.item.name}>{part.item.name}</h4>
            <span className="text-xs text-gray-400 font-mono">#{part.item.no}</span>
          </div>
          <p className="text-xs text-gray-500">{part.color_name}</p>
          <div className="w-full max-w-[200px] bg-gray-200 rounded-full h-1.5 mt-2 overflow-hidden">
            <div className={`h-full transition-all duration-300 ${isComplete ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${percentage}%` }}></div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <span className={`text-lg font-bold w-12 text-right ${isComplete ? "text-green-600" : "text-gray-800"}`}>
             {foundCount}<span className="text-gray-400 text-sm">/{part.quantity}</span>
          </span>
          
          <div className="flex gap-1">
             <button onClick={() => onUpdateCount(-1)} disabled={foundCount <= 0} className="w-8 h-8 flex items-center justify-center rounded bg-gray-100 hover:bg-red-100 text-gray-600 hover:text-red-600 disabled:opacity-30 border border-gray-200">-</button>
             <button onClick={() => onUpdateCount(1)} disabled={foundCount >= part.quantity} className="w-8 h-8 flex items-center justify-center rounded bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 disabled:opacity-30 border border-blue-100">+</button>
          </div>
        </div>
      </div>
    );
  }

  // --- CARD VIEWS (Compact & Large) ---
  const isCompact = viewMode === 'compact';

  return (
    <div className={`flex flex-col h-full bg-white rounded-2xl shadow-md border-2 transition-all duration-200 overflow-hidden ${isComplete ? 'border-green-400 bg-green-50' : 'border-gray-100 hover:shadow-xl hover:border-blue-200'}`}>
      
      {/* Image Area */}
      <div className={`${isCompact ? 'h-32 p-2' : 'h-48 p-4'} bg-gray-50 flex items-center justify-center border-b border-gray-100 relative transition-all`}>
        <img 
          src={part.item.image_url || part.item.thumbnail_url} 
          alt={part.item.name} 
          className="max-h-full max-w-full object-contain drop-shadow-sm transition-transform duration-300 hover:scale-110"
          onError={handleImageError}
        />
        
        <div className={`absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-1.5 py-0.5 rounded text-[10px] font-mono text-gray-500 border border-gray-200 shadow-sm`}>
          #{part.item.no}
        </div>

        {isComplete && (
          <div className="absolute top-2 right-2 bg-green-500 text-white p-1 rounded-full shadow-md animate-bounce">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className={`${isCompact ? 'p-3' : 'p-5'} flex flex-col flex-1`}>
        <div className="mb-2">
          <h4 className={`${isCompact ? 'text-sm line-clamp-2' : 'text-lg'} font-bold text-gray-800 leading-tight mb-1`} title={part.item.name}>
            {part.item.name}
          </h4>
          <p className={`${isCompact ? 'text-xs' : 'text-base'} text-gray-500 font-medium`}>
            {part.color_name}
          </p>
        </div>

        <div className="flex-1"></div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-3 overflow-hidden">
          <div className={`h-full transition-all duration-300 ${isComplete ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${percentage}%` }}></div>
        </div>

        {/* Controls Row */}
        <div className="flex items-end justify-between gap-2">
          <div className="flex items-baseline">
             <span className={`${isCompact ? 'text-2xl' : 'text-4xl'} font-extrabold tracking-tight ${isComplete ? "text-green-600" : "text-gray-800"}`}>
               {foundCount}
             </span>
             <span className={`${isCompact ? 'text-sm' : 'text-xl'} text-gray-400 font-medium ml-1`}>
               / {part.quantity}
             </span>
          </div>

          <div className="flex gap-1">
            <button 
              onClick={() => onUpdateCount(-1)}
              disabled={foundCount <= 0}
              className={`${isCompact ? 'w-8 h-8 text-lg' : 'w-12 h-12 text-2xl'} flex items-center justify-center rounded-xl bg-gray-100 hover:bg-red-100 text-gray-600 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold border border-gray-200 shadow-sm active:translate-y-0.5`}
            >
              -
            </button>
            <button 
              onClick={() => onUpdateCount(1)}
              disabled={foundCount >= part.quantity}
              className={`${isCompact ? 'w-8 h-8 text-lg' : 'w-12 h-12 text-2xl'} flex items-center justify-center rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold border border-blue-100 shadow-sm active:translate-y-0.5`}
            >
              +
            </button>
          </div>
        </div>
        
        {/* Quick Actions (Only in Large) */}
        {!isComplete && !isCompact && (
          <button 
            onClick={onMaxCount}
            className="mt-4 w-full py-2 text-sm text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors font-semibold"
          >
            Zaznacz wszystkie
          </button>
        )}
      </div>
    </div>
  );
};

export default InventoryItem;