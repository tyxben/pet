
import React from 'react';
import { Map as MapIcon, Footprints, CloudDrizzle, Shovel, BedDouble, Pause, Play, ShoppingBag, MessageCircle, Zap, Heart } from 'lucide-react';
import { Pet } from '../types';
import { ProgressBar } from './ProgressBar';

interface GameControlsProps {
    pet: Pet;
    isWalking: boolean;
    setIsWalking: (val: boolean) => void;
    showMarkMenu: boolean;
    setShowMarkMenu: (val: boolean) => void;
    sendMark: (type: 'PAW' | 'SMELL' | 'DIG' | 'SLEEP') => void;
    setShowShop: (val: boolean) => void;
    showChat: boolean;
    setShowChat: (val: boolean) => void;
    unreadCount: number;
    styles: {
        uiBgClass: string;
        modalBgClass: string;
        buttonSecondaryClass: string;
    };
}

export const GameControls: React.FC<GameControlsProps> = ({
    pet, isWalking, setIsWalking,
    showMarkMenu, setShowMarkMenu, sendMark,
    setShowShop, showChat, setShowChat, unreadCount,
    styles
}) => {
    // Mandatory Sleep Check
    const isExhausted = pet.energy < 30;
    const canWalk = !isExhausted;

    return (
        <>
            {/* Action Bar */}
            <div className="absolute bottom-24 left-0 right-0 flex justify-center gap-4 px-6 items-end z-20">
                <button 
                    onClick={() => setShowMarkMenu(!showMarkMenu)} 
                    className={`p-3 rounded-full shadow-lg transition active:scale-95 border-2 ${showMarkMenu ? 'bg-amber-100 border-amber-400 text-amber-700' : styles.buttonSecondaryClass}`}
                    disabled={isWalking} // Can't mark while walking
                >
                    <MapIcon size={20} />
                </button>
                
                {showMarkMenu && (
                    <div className={`absolute bottom-16 left-8 rounded-xl shadow-xl p-2 flex gap-2 animate-bounce-slow flex-col ${styles.modalBgClass}`}>
                        <button onClick={() => sendMark('PAW')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><Footprints size={14}/> Paw</button>
                        <button onClick={() => sendMark('SMELL')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><CloudDrizzle size={14}/> Scent</button>
                        <button onClick={() => sendMark('DIG')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><Shovel size={14}/> Dig</button>
                        <button onClick={() => sendMark('SLEEP')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><BedDouble size={14}/> Nap</button>
                    </div>
                )}

                <button 
                    onClick={() => setIsWalking(!isWalking)} 
                    className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold shadow-lg transform transition active:scale-95 ${
                        isWalking 
                        ? 'bg-yellow-400 text-yellow-900 hover:bg-yellow-300' 
                        : isExhausted 
                            ? 'bg-gray-400 text-gray-200 cursor-not-allowed border-2 border-gray-300' 
                            : 'bg-primary text-white hover:bg-green-500'
                    }`} 
                    disabled={!isWalking && isExhausted}
                >
                    {isWalking ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                    {isWalking ? 'Rest' : (isExhausted ? 'Sleeping Zzz...' : 'Walk')}
                </button>

                <button onClick={() => setShowShop(true)} className={`p-3 rounded-full shadow-lg transition active:scale-95 relative ${styles.buttonSecondaryClass}`}>
                    <ShoppingBag size={24} />
                    {pet.items.length > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{pet.items.length}</span>}
                </button>

                <button onClick={() => setShowChat(!showChat)} className={`p-3 rounded-full shadow-lg transition active:scale-95 relative ${showChat ? 'bg-blue-500 text-white' : styles.buttonSecondaryClass}`}>
                    <MessageCircle size={24} />
                    {!showChat && unreadCount > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold animate-pulse">{unreadCount}</span>}
                </button>
            </div>

            {/* Status Panel */}
            <div className={`absolute bottom-0 w-full backdrop-blur p-4 pb-6 rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.05)] border-t z-20 transition-colors duration-1000 ${styles.uiBgClass}`}>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <ProgressBar label="Energy" value={pet.energy} max={pet.maxEnergy} colorClass={pet.energy < 30 ? 'bg-red-400' : 'bg-yellow-400'} icon={<Zap size={14} className="text-yellow-600"/>}/>
                    </div>
                    <div className="flex-1">
                        <ProgressBar label="Happiness" value={pet.happiness} max={100} colorClass="bg-pink-400" icon={<Heart size={14} className="text-pink-600"/>}/>
                    </div>
                </div>
            </div>
        </>
    );
};
