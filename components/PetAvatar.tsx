
import React from 'react';
import { PetType } from '../types';
import { PET_DATA } from '../petData';

interface PetAvatarProps {
  type: PetType;
  isWalking: boolean;
}

export const PetAvatar: React.FC<PetAvatarProps> = ({ type, isWalking }) => {
  const config = PET_DATA[type];
  
  // Fallback if type is somehow invalid
  if (!config) return null;
  
  const { Icon, colorClass } = config;
  const commonClasses = `${isWalking ? 'animate-bounce-slow' : ''}`;

  return (
    <div className={`relative w-32 h-32 flex items-center justify-center bg-white/40 backdrop-blur-sm rounded-full border-4 border-white shadow-xl transition-transform duration-500 ${isWalking ? 'animate-walk' : ''}`}>
        {/* Background decoration */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-transparent to-black/5"></div>
        
        <Icon size={64} className={`${colorClass} ${commonClasses}`} />
        
        {/* Status indicator */}
        <div className={`absolute bottom-0 right-0 w-6 h-6 rounded-full border-2 border-white transition-colors duration-300 ${isWalking ? 'bg-green-500 animate-pulse' : 'bg-yellow-400'}`}></div>
    </div>
  );
};
