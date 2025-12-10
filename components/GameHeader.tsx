
import React from 'react';
import { MapPin, Compass, Users, Coins, Trophy, LogOut, Info } from 'lucide-react';
import { GameMode, Pet } from '../types';

interface GameHeaderProps {
    gameMode: GameMode;
    currentShard: number;
    localPeerCount: number;
    isPublicMode: boolean;
    showFestivalMode: boolean;
    setShowFestivalMode: (val: boolean) => void;
    setShowZoneSelector: (val: boolean) => void;
    playerId: string;
    pet: Pet;
    onExit: () => void;
    onShowHelp: () => void;
    styles: {
        uiBgClass: string;
    };
}

export const GameHeader: React.FC<GameHeaderProps> = ({
    gameMode, currentShard, localPeerCount, isPublicMode,
    showFestivalMode, setShowFestivalMode, setShowZoneSelector,
    playerId, pet, onExit, onShowHelp, styles
}) => {
    return (
        <header className={`${styles.uiBgClass} backdrop-blur p-3 shadow-sm z-10 flex justify-between items-center transition-colors duration-1000`}>
            <div className="flex items-center gap-2">
                <MapPin className="text-accent" size={20} />
                <div className="flex flex-col">
                    <div className="flex items-center gap-1 cursor-pointer hover:bg-white/10 rounded px-1" onClick={() => isPublicMode && setShowZoneSelector(true)}>
                        <span className="font-bold text-sm">
                            {gameMode === GameMode.LOCAL ? 'Local' : isPublicMode ? `Zone ${currentShard}` : gameMode === GameMode.ONLINE_SERVER ? 'MMO' : 'Private'}
                        </span>
                        {isPublicMode && <Compass size={12} className="text-primary"/>}
                    </div>
                    {(gameMode !== GameMode.LOCAL) && (
                        <div className="flex items-center gap-1">
                            <span className="text-[10px] bg-gray-100/20 px-1.5 py-0.5 rounded-full font-bold">{localPeerCount} Nearby</span>
                        </div>
                    )}
                    {isPublicMode && (
                        <div className="flex items-center gap-1 text-[10px] opacity-70 cursor-pointer hover:text-green-500" onClick={() => setShowFestivalMode(!showFestivalMode)}>
                            <Users size={10} /><span>{showFestivalMode ? 'Crowd ON' : 'Crowd OFF'}</span>
                        </div>
                    )}
                    {!isPublicMode && gameMode === GameMode.ONLINE_HOST && <span className="text-[10px] opacity-60">ID: {playerId}</span>}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <div className="flex items-center gap-3 mr-1">
                    <div className="flex items-center gap-1 bg-purple-500/20 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-lg text-xs font-bold"><Coins size={12} /><span>{pet.xp}</span></div>
                    <div className="flex items-center gap-1 bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 px-2 py-1 rounded-lg text-xs font-bold"><Trophy size={12} /><span>{pet.level}</span></div>
                </div>
                <button onClick={onExit} title="Exit Game" className="p-2 text-red-500 hover:bg-red-500/10 rounded-full transition-colors"><LogOut size={20} /></button>
                <button onClick={onShowHelp} className="p-2 opacity-60 hover:bg-white/20 rounded-full transition-colors"><Info size={20} /></button>
            </div>
        </header>
    );
};
