
import React from 'react';
import { Footprints, Trash2, ChevronDown, Tag, TreePine, Check, Users, Globe, Wifi, Copy, History } from 'lucide-react';
import { PetType, GameMode } from '../types';
import { PET_DATA } from '../petData';

interface StartScreenProps {
    inputName: string;
    setInputName: (val: string) => void;
    inputType: PetType;
    setInputType: (val: PetType) => void;
    gameMode: GameMode;
    setGameMode: (val: GameMode) => void;
    joinId: string;
    setJoinId: (val: string) => void;
    savedRooms: string[];
    handleClearHistory: () => void;
    serverUrl: string;
    setServerUrl: (val: string) => void;
    currentShard: number;
    playerId: string;
    hasCopiedId: boolean;
    copyId: () => void;
    handleStartGame: () => void;
    handleContinueGame?: () => void;
    handleDeleteSave: () => void;
    hasSave: boolean;
    styles: {
        modalBgClass: string;
        inputBgClass: string;
    };
    isNight: boolean;
}

export const StartScreen: React.FC<StartScreenProps> = ({
    inputName, setInputName,
    inputType, setInputType,
    gameMode, setGameMode,
    joinId, setJoinId,
    savedRooms, handleClearHistory,
    serverUrl, setServerUrl,
    currentShard, playerId,
    hasCopiedId, copyId,
    handleStartGame, handleContinueGame, handleDeleteSave, hasSave,
    styles, isNight
}) => {
    const { modalBgClass, inputBgClass } = styles;

    return (
        <div className="min-h-screen flex items-center justify-center p-4 z-10">
            <div className={`${modalBgClass} max-w-md w-full rounded-2xl shadow-2xl p-8 text-center border-b-8 border-primary overflow-y-auto max-h-[90vh] transition-colors duration-1000`}>
                <div className="flex justify-center mb-4">
                    <Footprints size={50} className="text-primary animate-bounce-slow" />
                </div>
                <h1 className="text-2xl font-bold mb-1">PawPaths</h1>
                <p className={`mb-4 text-sm ${isNight ? 'text-gray-400' : 'text-gray-500'}`}>Start your cozy walking adventure.</p>
                
                <div className="space-y-4 text-left">
                    {/* Name Input */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className={`text-sm font-bold ${isNight ? 'text-gray-300' : 'text-gray-700'}`}>Pet Name</label>
                            {hasSave && (
                                <button onClick={handleDeleteSave} className="text-xs text-red-400 flex items-center gap-1 hover:text-red-600">
                                    <Trash2 size={12}/> Reset
                                </button>
                            )}
                        </div>
                        <input 
                            type="text" 
                            value={inputName}
                            onChange={(e) => setInputName(e.target.value)}
                            className={`w-full px-4 py-3 rounded-xl border-2 focus:border-primary focus:outline-none transition-colors ${inputBgClass}`}
                            placeholder="e.g. Buddy, Luna..."
                        />
                    </div>
                    
                    {/* Pet Selection */}
                    <div>
                        <label className={`block text-sm font-bold mb-2 ${isNight ? 'text-gray-300' : 'text-gray-700'}`}>Choose Companion</label>
                        <div className="relative">
                            <select 
                                value={inputType}
                                onChange={(e) => setInputType(e.target.value as PetType)}
                                className={`w-full appearance-none px-4 py-3 rounded-xl border-2 focus:border-primary focus:outline-none cursor-pointer font-bold ${inputBgClass}`}
                            >
                                {Object.values(PET_DATA).map((config) => (
                                    <option key={config.id} value={config.id}>
                                        {config.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 opacity-50 pointer-events-none" size={20} />
                        </div>

                        {/* Preview Card */}
                        {(() => {
                            const selectedConfig = PET_DATA[inputType] || PET_DATA[PetType.DOG];
                            const { Icon, colorClass, bgClass, borderClass, label, description, personality } = selectedConfig;
                            return (
                                <div className={`mt-3 p-4 rounded-xl border-2 transition-all ${bgClass} ${borderClass}`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`p-3 bg-white rounded-full shadow-sm border-2 ${borderClass}`}>
                                            {Icon && <Icon size={40} className={colorClass} />}
                                        </div>
                                        <div className="flex-1">
                                            <h3 className={`font-bold text-lg ${colorClass}`}>{label}</h3>
                                            <p className="text-xs text-gray-600 leading-snug">{description}</p>
                                        </div>
                                    </div>
                                    <div className="mt-3 flex flex-wrap gap-1">
                                        {personality.map((trait: string, idx: number) => (
                                            <span key={idx} className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white/60 text-gray-600 border border-black/5 flex items-center gap-1">
                                                <Tag size={8} /> {trait}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}
                    </div>

                    {/* Game Mode Selection */}
                    <div className={`border-t pt-4 ${isNight ? 'border-gray-700' : 'border-gray-100'}`}>
                        <label className={`block text-sm font-bold mb-2 ${isNight ? 'text-gray-300' : 'text-gray-700'}`}>Game Mode</label>
                        
                        <button 
                            onClick={() => setGameMode(GameMode.PUBLIC_LOBBY)}
                            className={`w-full mb-3 p-3 rounded-xl border-2 flex items-center gap-3 transition-all ${
                                gameMode === GameMode.PUBLIC_LOBBY 
                                ? 'bg-green-500/20 border-green-500 text-green-600 ring-2 ring-green-200'
                                : `border-transparent hover:border-gray-300 ${isNight ? 'bg-slate-700 text-gray-300' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`
                            }`}
                        >
                            <div className="bg-green-100 p-2 rounded-full">
                                <TreePine size={20} className="text-green-600"/>
                            </div>
                            <div className="text-left">
                                <div className="font-bold text-sm">Enter Public Park</div>
                                <div className="text-[10px] opacity-70">Join global MMO server (Zone {currentShard})</div>
                            </div>
                            <div className="ml-auto">
                                {gameMode === GameMode.PUBLIC_LOBBY && <Check size={16} className="text-green-600"/>}
                            </div>
                        </button>

                        <div className="flex gap-2 mb-3">
                            <button 
                                onClick={() => setGameMode(GameMode.LOCAL)} 
                                className={`flex-1 py-2 px-1 text-xs font-bold rounded-lg border-2 flex flex-col items-center gap-1 transition-all ${
                                    gameMode === GameMode.LOCAL 
                                    ? 'bg-green-500/20 border-green-500 text-green-600' 
                                    : `border-transparent ${isNight ? 'bg-slate-700 text-gray-400' : 'bg-gray-50 text-gray-400'}`
                                }`}
                            >
                                <Users size={16} /> Local
                            </button>
                            <button 
                                onClick={() => setGameMode(GameMode.ONLINE_HOST)} 
                                className={`flex-1 py-2 px-1 text-xs font-bold rounded-lg border-2 flex flex-col items-center gap-1 transition-all ${
                                    gameMode === GameMode.ONLINE_HOST 
                                    ? 'bg-blue-500/20 border-blue-500 text-blue-600' 
                                    : `border-transparent ${isNight ? 'bg-slate-700 text-gray-400' : 'bg-gray-50 text-gray-400'}`
                                }`}
                            >
                                <Globe size={16} /> Host
                            </button>
                            <button 
                                onClick={() => setGameMode(GameMode.ONLINE_JOIN)} 
                                className={`flex-1 py-2 px-1 text-xs font-bold rounded-lg border-2 flex flex-col items-center gap-1 transition-all ${
                                    gameMode === GameMode.ONLINE_JOIN 
                                    ? 'bg-purple-500/20 border-purple-500 text-purple-600' 
                                    : `border-transparent ${isNight ? 'bg-slate-700 text-gray-400' : 'bg-gray-50 text-gray-400'}`
                                }`}
                            >
                                <Wifi size={16} /> Join
                            </button>
                        </div>
                        
                        <div className="mb-3">
                            <button 
                                onClick={() => setGameMode(GameMode.ONLINE_SERVER)}
                                className={`w-full p-2 text-xs font-bold rounded-lg border-2 flex items-center justify-center gap-2 transition-all ${
                                    gameMode === GameMode.ONLINE_SERVER 
                                    ? 'bg-indigo-500/20 border-indigo-500 text-indigo-600' 
                                    : `border-transparent ${isNight ? 'bg-slate-700 text-gray-400' : 'bg-gray-50 text-gray-400'}`
                                }`}
                            >
                                <Wifi size={14} /> Connect to Custom MMO Server
                            </button>
                            {gameMode === GameMode.ONLINE_SERVER && (
                                <input 
                                    type="text" 
                                    value={serverUrl}
                                    onChange={(e) => setServerUrl(e.target.value)}
                                    className={`w-full mt-2 p-2 text-xs border rounded ${inputBgClass}`}
                                    placeholder="ws://localhost:8080"
                                />
                            )}
                        </div>

                        {/* Host Config UI */}
                        {gameMode === GameMode.ONLINE_HOST && (
                            <div className="bg-blue-500/10 p-3 rounded-xl text-xs mb-2 border border-blue-500/20">
                                <p className="text-blue-600 font-bold mb-1">Private Room Host</p>
                                <p className="mb-2 opacity-80">Share this ID with friends.</p>
                                <div className="flex gap-2">
                                    <code className={`px-2 py-2 rounded border font-mono flex-1 text-center text-lg tracking-wider ${inputBgClass}`}>{playerId}</code>
                                    <button onClick={copyId} className="p-2 bg-blue-200 text-blue-700 rounded hover:bg-blue-300">
                                        {hasCopiedId ? <Check size={16}/> : <Copy size={16}/>}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Join Config UI */}
                        {gameMode === GameMode.ONLINE_JOIN && (
                            <div className="bg-purple-500/10 p-3 rounded-xl text-xs mb-2 border border-purple-500/20">
                                <div className="flex justify-between items-center mb-1">
                                    <p className="text-purple-600 font-bold">Join Private Room</p>
                                    {savedRooms.length > 0 && (
                                        <button onClick={handleClearHistory} title="Clear history" className="text-purple-400 hover:text-purple-600">
                                            <Trash2 size={12} />
                                        </button>
                                    )}
                                </div>
                                
                                {savedRooms.length > 0 && (
                                    <div className="mb-2">
                                        <div className="relative">
                                            <select 
                                                onChange={(e) => setJoinId(e.target.value)}
                                                value={savedRooms.includes(joinId) ? joinId : ""}
                                                className={`w-full p-2 pl-8 rounded border focus:outline-purple-500 appearance-none ${inputBgClass}`}
                                            >
                                                <option value="" disabled>Select Recent Room...</option>
                                                {savedRooms.map(room => (
                                                    <option key={room} value={room}>{room}</option>
                                                ))}
                                            </select>
                                            <History className="absolute left-2 top-2.5 opacity-50 pointer-events-none" size={16} />
                                        </div>
                                    </div>
                                )}

                                <input 
                                    type="text" 
                                    value={joinId}
                                    onChange={(e) => setJoinId(e.target.value)}
                                    placeholder="Enter Room ID..."
                                    className={`w-full p-2 rounded border focus:outline-purple-500 ${inputBgClass}`}
                                />
                            </div>
                        )}
                    </div>

                    {hasSave && handleContinueGame && (
                        <button
                            onClick={handleContinueGame}
                            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg transform transition active:scale-95 mt-2"
                        >
                            Continue Adventure
                        </button>
                    )}
                    <button
                        onClick={handleStartGame}
                        disabled={!inputName || (gameMode === GameMode.ONLINE_JOIN && !joinId)}
                        className="w-full bg-primary hover:bg-green-500 text-white font-bold py-4 rounded-xl shadow-lg transform transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                    >
                        {hasSave ? 'New Adventure' : (gameMode === GameMode.ONLINE_JOIN ? 'Connect & Play' : 'Start Adventure')}
                    </button>
                </div>
            </div>
        </div>
    );
};
