
import React from 'react';
import { PetType } from '../types';
import { PET_DATA } from '../petData';

interface PetAvatarProps {
  type: PetType;
  isWalking: boolean;
  energy: number;
}

export const PetAvatar: React.FC<PetAvatarProps> = ({ type, isWalking, energy }) => {
  const config = PET_DATA[type];
  
  // Fallback if type is somehow invalid
  if (!config) return null;
  
  const { Icon, colorClass } = config;
  
  // Logic for states
  const isSleeping = !isWalking && energy < 30;
  
  // Animation classes
  let animClasses = '';
  if (isWalking) {
      animClasses = 'animate-walk';
  } else if (!isSleeping) {
      animClasses = 'animate-breathe'; // Idle breathing
  }

  // Visual filters for sleep
  const containerClasses = isSleeping ? 'grayscale opacity-80' : '';

  return (
    <div className={`relative w-32 h-32 flex items-center justify-center bg-white/40 backdrop-blur-sm rounded-full border-4 border-white shadow-xl transition-all duration-500 ${animClasses} ${containerClasses}`}>
        {/* Background decoration */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-transparent to-black/5"></div>
        
        <Icon size={64} className={`${colorClass} ${isWalking ? 'animate-bounce-slow' : ''}`} />
        
        {/* Sleep Particles */}
        {isSleeping && (
            <>
                <div className="absolute -top-4 right-2 text-blue-500 font-bold text-lg animate-float-z">Zzz</div>
                <div className="absolute -top-8 right-0 text-blue-400 font-bold text-sm animate-float-z" style={{ animationDelay: '1s' }}>zZ</div>
            </>
        )}

        {/* Status indicator */}
        <div className={`absolute bottom-0 right-0 w-6 h-6 rounded-full border-2 border-white transition-colors duration-300 ${isWalking ? 'bg-green-500 animate-pulse' : isSleeping ? 'bg-gray-400' : 'bg-yellow-400'}`}></div>
    </div>
  );
};
