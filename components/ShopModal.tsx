
import React from 'react';
import { Store, X, Coins, Utensils, Zap, Heart, Package } from 'lucide-react';
import { Pet, PetType, FoodItem } from '../types';
import { PET_DATA } from '../petData';

interface ShopModalProps {
    pet: Pet;
    onClose: () => void;
    onFeed: (food: FoodItem) => void;
    styles: {
        modalBgClass: string;
    };
}

export const ShopModal: React.FC<ShopModalProps> = ({ pet, onClose, onFeed, styles }) => {
    const { modalBgClass } = styles;

    return (
        <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className={`${modalBgClass} rounded-2xl w-full max-w-sm p-4 max-h-[80vh] overflow-y-auto`}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold flex items-center gap-2"><Store className="text-orange-500"/> Pet Shop</h2>
                    <button onClick={onClose} className="opacity-50 hover:opacity-100"><X size={24}/></button>
                </div>
                
                <div className="bg-purple-500/10 p-3 rounded-xl mb-4 flex justify-between items-center border border-purple-500/20">
                    <span className="text-sm font-bold text-purple-700 dark:text-purple-300">Your Balance</span>
                    <span className="font-bold text-purple-600 dark:text-purple-300 flex items-center gap-1"><Coins size={16}/> {pet.xp} XP</span>
                </div>

                <div className="mb-4">
                    <h3 className="text-sm font-bold opacity-80 mb-2 flex gap-1 items-center"><Utensils size={14}/> Favorites</h3>
                    <div className="space-y-2">
                        {PET_DATA[pet.type]?.foods.map(food => {
                            const ownedCount = pet.items.filter(i => i.toLowerCase() === food.id.toLowerCase()).length;
                            return (
                                <div key={food.id} className="flex items-center justify-between p-3 border border-gray-200/50 rounded-xl hover:border-orange-400/50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="text-2xl">{food.icon}</div>
                                        <div>
                                            <div className="font-bold text-sm">{food.name}</div>
                                            <div className="text-xs opacity-60 flex gap-2">
                                                <span className="flex items-center gap-0.5"><Zap size={10}/> +{food.energy}</span>
                                                <span className="flex items-center gap-0.5"><Heart size={10}/> +{food.happiness}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => onFeed(food)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-transform active:scale-95 ${
                                            ownedCount > 0 
                                            ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                                            : pet.xp >= food.cost 
                                                ? 'bg-orange-100 text-orange-700 hover:bg-orange-200' 
                                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        }`}
                                        disabled={ownedCount === 0 && pet.xp < food.cost}
                                    >
                                        {ownedCount > 0 ? (
                                            <span className="flex flex-col items-center">
                                                <span>Feed</span>
                                                <span className="text-[9px] opacity-70">Own: {ownedCount}</span>
                                            </span>
                                        ) : (
                                            <span className="flex flex-col items-center">
                                                <span>Buy</span>
                                                <span className="text-[9px] opacity-70">{food.cost > 0 ? `${food.cost} XP` : 'Free'}</span>
                                            </span>
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
                
                {/* Inventory Section */}
                {pet.items.length > 0 && (
                    <div>
                        <h3 className="text-sm font-bold opacity-80 mb-2 flex gap-1 items-center"><Package size={14}/> Your Backpack</h3>
                        <div className="grid grid-cols-4 gap-2">
                            {Array.from(new Set(pet.items)).map(itemId => {
                                // Count
                                const count = pet.items.filter(i => i === itemId).length;
                                
                                // Find def
                                let itemDef = PET_DATA[pet.type].foods.find(f => f.id === itemId);
                                if (!itemDef) {
                                    for(const t of Object.values(PetType)) {
                                        itemDef = PET_DATA[t].foods.find(f => f.id === itemId);
                                        if(itemDef) break;
                                    }
                                }
                                if (!itemDef) itemDef = { id: itemId, name: itemId, cost: 0, energy: 5, happiness: 5, icon: '📦' };
                                
                                return (
                                    <button 
                                        key={itemId}
                                        onClick={() => onFeed(itemDef!)}
                                        className="p-2 border border-gray-200/50 rounded-lg flex flex-col items-center gap-1 hover:bg-gray-100/10 active:scale-95 transition"
                                    >
                                        <span className="text-2xl">{itemDef.icon}</span>
                                        <span className="text-[10px] font-bold opacity-70 truncate w-full text-center">{itemDef.name}</span>
                                        <span className="text-[9px] bg-gray-200 text-gray-800 px-1.5 rounded-full">x{count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
