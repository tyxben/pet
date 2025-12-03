
import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { WorldState } from '../types';

interface WorldBackgroundProps {
    worldState: WorldState;
    isNight: boolean;
}

export const WorldBackground: React.FC<WorldBackgroundProps> = ({ worldState, isNight }) => {
    const isMorning = worldState.timeOfDay === 'MORNING';
    const isRain = worldState.weather === 'RAIN';

    return (
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
            {/* Celestial Bodies */}
            <div className={`absolute top-10 right-10 transition-all duration-[3000ms] ${isNight ? 'opacity-100' : 'opacity-0'}`}>
                <Moon className="text-yellow-100" size={64} fill="currentColor"/>
            </div>
            <div className={`absolute top-10 left-10 transition-all duration-[3000ms] ${!isNight ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'}`}>
                <Sun className={`${isMorning ? 'text-orange-300' : 'text-yellow-400'}`} size={80} fill="currentColor"/>
            </div>

            {/* Stars */}
            {isNight && Array.from({length: 20}).map((_, i) => (
                <div key={i} className="star animate-twinkle" style={{
                    top: `${Math.random() * 50}%`, left: `${Math.random() * 100}%`,
                    width: `${Math.random() * 3}px`, height: `${Math.random() * 3}px`,
                    animationDelay: `${Math.random() * 2}s`
                }}></div>
            ))}

            {/* Rain */}
            {isRain && Array.from({length: 40}).map((_, i) => (
                <div key={`rain-${i}`} className="absolute w-[1px] h-4 bg-blue-300/50 animate-rain" style={{
                    left: `${Math.random() * 100}%`,
                    animationDuration: `${0.5 + Math.random() * 0.5}s`,
                    animationDelay: `${Math.random()}s`
                }}></div>
            ))}
        </div>
    );
};
