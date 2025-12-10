
import React from 'react';
import { Footprints, CloudDrizzle } from 'lucide-react';
import { GroundMark } from '../types';

interface GroundMarkLayerProps {
    marks: GroundMark[];
}

export const GroundMarkLayer: React.FC<GroundMarkLayerProps> = ({ marks }) => {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            {marks.map(mark => (
                <div key={mark.id} className="absolute text-gray-400/50 transition-opacity duration-1000" style={{ left: `${mark.x}%`, top: `${mark.y}%`, fontSize: '1.5rem' }}>
                    {mark.type === 'PAW' && <Footprints size={24} className="rotate-45"/>}
                    {mark.type === 'SMELL' && <CloudDrizzle size={24} className="text-green-800/40"/>}
                    {mark.type === 'DIG' && <div className="w-6 h-3 bg-stone-700/30 rounded-full"></div>}
                    {mark.type === 'SLEEP' && <div className="text-xs font-bold">Zzz</div>}
                </div>
            ))}
        </div>
    );
};
