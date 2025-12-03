
import { useState, useEffect } from 'react';
import { WorldState } from '../types';

export const useEnvironment = () => {
    const [worldState, setWorldState] = useState<WorldState>({ timeOfDay: 'DAY', weather: 'CLEAR' });

    useEffect(() => {
        const updateWorld = () => {
            const hour = new Date().getHours();
            let time: WorldState['timeOfDay'] = 'DAY';
            if (hour >= 5 && hour < 11) time = 'MORNING';
            else if (hour >= 11 && hour < 17) time = 'DAY';
            else if (hour >= 17 && hour < 20) time = 'DUSK';
            else time = 'NIGHT';

            // Simple random weather change every hour check (could be complex later)
            // For now, keep it mostly CLEAR for aesthetics
            
            setWorldState(prev => {
                if (prev.timeOfDay !== time) return { ...prev, timeOfDay: time };
                return prev;
            });
        };
        
        updateWorld();
        const timer = setInterval(updateWorld, 60000); // Check every minute
        return () => clearInterval(timer);
    }, []);

    const isNight = worldState.timeOfDay === 'NIGHT';
    const isMorning = worldState.timeOfDay === 'MORNING';

    // Dynamic Theme Classes
    const getThemeGradient = () => {
        switch (worldState.timeOfDay) {
            case 'MORNING': return 'from-orange-100 to-sky-200';
            case 'DAY': return 'from-sky-200 to-green-100';
            case 'DUSK': return 'from-indigo-200 to-orange-100';
            case 'NIGHT': return 'from-slate-900 via-purple-900 to-slate-800 text-white';
        }
    };

    // UI Adaptation Classes
    const uiBgClass = isNight ? 'bg-slate-900/90 text-white border-slate-700' : 'bg-white/90 text-dark border-white';
    const modalBgClass = isNight ? 'bg-slate-800 text-white border-slate-700' : 'bg-white text-gray-800 border-white';
    const inputBgClass = isNight ? 'bg-slate-900 border-slate-600 text-white focus:border-blue-500' : 'bg-white border-gray-200 text-gray-800 focus:border-primary';
    const buttonSecondaryClass = isNight ? 'bg-slate-700 text-gray-200 hover:bg-slate-600' : 'bg-white text-gray-500 hover:bg-gray-100';

    return {
        worldState,
        isNight,
        isMorning,
        themeGradient: getThemeGradient(),
        styles: {
            uiBgClass,
            modalBgClass,
            inputBgClass,
            buttonSecondaryClass
        }
    };
};
