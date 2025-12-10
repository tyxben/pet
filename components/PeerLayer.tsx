
import React from 'react';
import { RemotePeer, PetType } from '../types';
import { PET_DATA } from '../petData';
import { PetAvatar } from './PetAvatar';

interface PeerLayerProps {
    peers: Map<string, RemotePeer>;
    playerId: string;
    onPeerClick: (peerId: string) => void;
    showFestivalMode: boolean;
}

export const PeerLayer: React.FC<PeerLayerProps> = ({ peers, playerId, onPeerClick, showFestivalMode }) => {
    
    // Ghost Logic
    const renderGhosts = () => {
        const ghostCount = 60;
        const ghosts = [];
        const types = Object.values(PetType);
        for(let i=0; i<ghostCount; i++) {
            const type = types[i % types.length];
            const style = { top: `${Math.random() * 80 + 10}%`, left: `${Math.random() * 90}%`, opacity: 0.3, animationDuration: `${10 + Math.random() * 20}s`, animationDelay: `${Math.random() * -10}s` };
            ghosts.push(
                <div key={i} className={`absolute animate-bounce-slow float-${(i % 5) + 1} grayscale transition-all duration-1000`} style={style}>
                    <PetAvatar type={type} isWalking={true} energy={100} />
                </div>
            );
        }
        return <div className="absolute inset-0 pointer-events-none overflow-hidden">{ghosts}</div>;
    };

    const getPeerIconConfig = (type: PetType) => PET_DATA[type] || PET_DATA[PetType.DOG];

    return (
        <>
            {showFestivalMode && renderGhosts()}
            
            <div className="absolute top-4 w-full px-4 z-10">
                <div className="flex flex-wrap gap-4 justify-center opacity-80">
                    {(Array.from(peers.values()) as RemotePeer[]).map((peer) => {
                        const peerConfig = getPeerIconConfig(peer.petType);
                        const PeerIcon = peerConfig.Icon;
                        return peer.id !== playerId && (
                            <div key={peer.id} className="flex flex-col items-center animate-pulse transition-all duration-500 cursor-pointer group" onClick={() => onPeerClick(peer.id)}>
                                <div className="relative">
                                    <div className="w-12 h-12 bg-white/50 rounded-full flex items-center justify-center border-2 border-white/60 backdrop-blur-sm group-hover:border-primary group-hover:bg-white transition-colors">
                                        {PeerIcon && <PeerIcon size={20} className={peerConfig.colorClass}/>}
                                    </div>
                                    {peer.lastInteraction && (Date.now() - peer.lastInteraction.timestamp < 3000) && (
                                        <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xl animate-bounce">{peer.lastInteraction.emoji}</div>
                                    )}
                                    {peer.isWalking && <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border border-white"></div>}
                                </div>
                                <span className="text-[10px] font-bold text-gray-600 mt-1 bg-white/60 px-1 rounded">{peer.name}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
};
