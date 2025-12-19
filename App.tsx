
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Pet, PetType, LogEntry, RemotePeer, NetworkMessage, ChatMessage, GameMode, InteractionType, GroundMark, FoodItem } from './types';
import { generateWalkEvent, chatWithPet } from './services/geminiService';
import { PetAvatar } from './components/PetAvatar';
import { PET_DATA } from './petData';
import { Hand, Smile, Eye, Gift, Play, Send, WifiOff, X, Map as MapIcon, Info, Utensils, Users, Trash2, History, Heart } from 'lucide-react';
import Peer, { DataConnection } from 'peerjs';

// MODULAR COMPONENTS & HOOKS
import { useEnvironment } from './hooks/useEnvironment';
import { WorldBackground } from './components/WorldBackground';
import { StartScreen } from './components/StartScreen';
import { ShopModal } from './components/ShopModal';
import { GameHeader } from './components/GameHeader';
import { GameControls } from './components/GameControls';
import { PeerLayer } from './components/PeerLayer';
import { GroundMarkLayer } from './components/GroundMarkLayer';

// CONFIG
import { GAME_SETTINGS } from './config/settings';

const INITIAL_PET: Pet = {
  name: '',
  type: PetType.DOG,
  level: 1,
  xp: 0,
  xpToNextLevel: 100,
  energy: 100,
  maxEnergy: 100,
  happiness: 80,
  items: []
};

const CHANNEL_NAME = 'pawpaths_v1';
const BASE_LOBBY_ID = 'pawpaths-park-global-v2';

interface FloatingText {
    id: string;
    text: string;
    color: string;
    x: number;
    y: number;
}

export default function App() {
  const { worldState, isNight, themeGradient, styles } = useEnvironment();
  
  const [pet, setPet] = useState<Pet>(INITIAL_PET);
  const [isWalking, setIsWalking] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isProcessingEvent, setIsProcessingEvent] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showFestivalMode, setShowFestivalMode] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  const [gameMode, setGameMode] = useState<GameMode>(GameMode.LOCAL);
  const [playerId] = useState(() => Math.random().toString(36).substring(2, 9));
  const [peers, setPeers] = useState<Map<string, RemotePeer>>(new Map());
  const [unreadCount, setUnreadCount] = useState(0);
  const [hostDisconnected, setHostDisconnected] = useState(false);
  const [isPublicMode, setIsPublicMode] = useState(false);
  const [myReaction, setMyReaction] = useState<{emoji: string, timestamp: number} | null>(null);
  const [showMarkMenu, setShowMarkMenu] = useState(false);
  const [groundMarks, setGroundMarks] = useState<GroundMark[]>([]);
  const [currentShard, setCurrentShard] = useState(1);
  const [showZoneSelector, setShowZoneSelector] = useState(false);
  
  const channelRef = useRef<BroadcastChannel | null>(null);
  const peerInstance = useRef<Peer | null>(null);
  const peerConnections = useRef<Map<string, DataConnection>>(new Map());
  const hostConnection = useRef<DataConnection | null>(null);
  const [serverUrl, setServerUrl] = useState('ws://localhost:8080');

  const [inputName, setInputName] = useState('');
  const [inputType, setInputType] = useState<PetType>(PetType.DOG);
  const [joinId, setJoinId] = useState('');
  const [savedRooms, setSavedRooms] = useState<string[]>([]);
  const [hasCopiedId, setHasCopiedId] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((text: string, type: LogEntry['type'] = 'info', color?: string) => {
    setLogs(prev => [...prev.slice(-49), { id: Date.now().toString() + Math.random(), text, type, color }]);
    if (type === 'event' && !showShop) {
         setUnreadCount(prev => prev + 1);
    }
  }, [showShop]);

  const spawnFloatingText = useCallback((text: string, color: string) => {
      const id = Date.now().toString() + Math.random();
      const x = 50 + (Math.random() * 20 - 10);
      const y = 40 + (Math.random() * 10 - 5);
      setFloatingTexts(prev => [...prev, { id, text, color, x, y }]);
      setTimeout(() => { setFloatingTexts(prev => prev.filter(t => t.id !== id)); }, GAME_SETTINGS.FLOATING_TEXT_DURATION);
  }, []);

  const broadcastMessage = (msg: NetworkMessage) => {
    const lobbyId = `${BASE_LOBBY_ID}-shard-${currentShard}`;
    const isHost = (gameMode === GameMode.ONLINE_HOST) || (gameMode === GameMode.PUBLIC_LOBBY && peerInstance.current?.id === lobbyId);
    if (gameMode === GameMode.LOCAL && channelRef.current) {
        channelRef.current.postMessage(msg);
    } else if (isHost) {
        peerConnections.current.forEach(c => { if(c.open) c.send(msg); });
    } else if (hostConnection.current?.open) {
        hostConnection.current.send(msg);
    }
  };

  const handleIncomingInteraction = useCallback((payload: { fromId: string; toId: string; type: InteractionType; emoji: string }) => {
      if (payload.toId === playerId) {
          const senderName = peers.get(payload.fromId)?.name || 'Someone';
          addLog(`${senderName} interacted with you! ${payload.emoji}`, 'event', 'text-pink-600 font-bold bg-pink-50 p-1 rounded');
          setMyReaction({ emoji: payload.emoji, timestamp: Date.now() });
          setTimeout(() => setMyReaction(null), GAME_SETTINGS.REACTION_DURATION);
          setPet(p => ({...p, happiness: Math.min(100, p.happiness + 3)}));
          spawnFloatingText(`+3 Happy`, 'text-pink-500');
      } else {
          setPeers(prev => {
              const next = new Map(prev);
              const target = next.get(payload.toId);
              if (target) next.set(payload.toId, { ...target, lastInteraction: { emoji: payload.emoji, timestamp: Date.now() } });
              return next;
          });
      }
  }, [peers, playerId, addLog, spawnFloatingText]);

  const handleIncomingGift = useCallback((payload: { fromId: string; toId: string; itemId: string; itemName: string; itemIcon: string }) => {
      if (payload.toId === playerId) {
          const senderName = peers.get(payload.fromId)?.name || 'Someone';
          addLog(`🎁 ${senderName} sent you a ${payload.itemName}!`, 'event', 'text-purple-600 font-bold bg-purple-50 p-2 rounded');
          setPet(prev => ({ ...prev, items: [...prev.items, payload.itemId], happiness: Math.min(100, prev.happiness + 15) }));
          spawnFloatingText(`+15 Happy`, 'text-pink-600');
          setMyReaction({ emoji: '🎁', timestamp: Date.now() });
          setTimeout(() => setMyReaction(null), GAME_SETTINGS.REACTION_DURATION);
      }
  }, [peers, playerId, addLog, spawnFloatingText]);

  // PeerJS logic
  useEffect(() => {
    if (!gameStarted) return;
    
    if (gameMode === GameMode.LOCAL) {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        channelRef.current = ch;
        ch.onmessage = (e) => {
            const msg = e.data as NetworkMessage;
            // Fix: Pull msg.payload out into a local variable to preserve narrowed type inside closures
            if (msg.type === 'HEARTBEAT') {
                const peer = msg.payload;
                setPeers(prev => { 
                    const n = new Map<string, RemotePeer>(prev); 
                    n.set(peer.id, { ...peer, lastSeen: Date.now() }); 
                    return n; 
                });
            }
            else if (msg.type === 'INTERACT') handleIncomingInteraction(msg.payload);
            else if (msg.type === 'GIFT') handleIncomingGift(msg.payload);
            else if (msg.type === 'MARK') setGroundMarks(p => [...p, msg.payload]);
        };
        return () => ch.close();
    } else {
        const isHost = gameMode === GameMode.ONLINE_HOST || gameMode === GameMode.PUBLIC_LOBBY;
        const myPeerId = isHost && gameMode === GameMode.ONLINE_HOST ? playerId : undefined;
        const peer = new Peer(myPeerId);
        peerInstance.current = peer;

        peer.on('open', (id) => {
            console.log('My peer ID is: ' + id);
            if (gameMode === GameMode.ONLINE_JOIN && joinId) {
                const conn = peer.connect(joinId);
                setupConnection(conn);
            }
        });

        peer.on('connection', (conn) => {
            peerConnections.current.set(conn.peer, conn);
            setupConnection(conn);
        });

        const setupConnection = (conn: DataConnection) => {
            conn.on('data', (data: any) => {
                const msg = data as NetworkMessage;
                // Fix: Pull msg.payload out into a local variable to preserve narrowed type inside closures
                if (msg.type === 'HEARTBEAT') {
                    const peer = msg.payload;
                    setPeers(prev => { 
                        const n = new Map<string, RemotePeer>(prev); 
                        n.set(peer.id, { ...peer, lastSeen: Date.now() }); 
                        return n; 
                    });
                }
                else if (msg.type === 'STATE_SYNC') setPeers(new Map(msg.payload.map(p => [p.id, p])));
                else if (msg.type === 'INTERACT') handleIncomingInteraction(msg.payload);
                else if (msg.type === 'GIFT') handleIncomingGift(msg.payload);
                else if (msg.type === 'MARK') setGroundMarks(p => [...p, msg.payload]);
            });
            conn.on('close', () => {
                peerConnections.current.delete(conn.peer);
                if (conn.peer === joinId) setHostDisconnected(true);
            });
            if (conn.peer === joinId) hostConnection.current = conn;
        };

        return () => {
            peer.destroy();
        };
    }
  }, [gameMode, gameStarted, playerId, joinId, handleIncomingInteraction, handleIncomingGift]);

  // Heartbeat loop
  useEffect(() => {
      if (!gameStarted) return;
      const interval = setInterval(() => {
          const myState: RemotePeer = { id: playerId, name: pet.name, petType: pet.type, level: pet.level, isWalking: isWalking, lastSeen: Date.now(), lastInteraction: myReaction || undefined };
          broadcastMessage({ type: 'HEARTBEAT', payload: myState });
          
          // Cleanup old peers
          setPeers(p => {
              const n = new Map<string, RemotePeer>(p);
              const now = Date.now();
              n.forEach((v, k) => { if (now - v.lastSeen > GAME_SETTINGS.PEER_TIMEOUT_MS) n.delete(k); });
              return n;
          });
      }, GAME_SETTINGS.HEARTBEAT_INTERVAL);
      return () => clearInterval(interval);
  }, [gameStarted, playerId, pet, isWalking, myReaction]);

  const checkLevelUp = useCallback((currentPet: Pet) => {
    if (currentPet.xp >= currentPet.xpToNextLevel) {
      const overflow = currentPet.xp - currentPet.xpToNextLevel;
      const newLevel = currentPet.level + 1;
      setPet(p => ({ ...p, level: newLevel, xp: overflow, xpToNextLevel: Math.floor(p.xpToNextLevel * GAME_SETTINGS.XP_LEVEL_UP_MULTIPLIER), maxEnergy: p.maxEnergy + 10, energy: p.maxEnergy + 10 }));
      addLog(`🎉 LEVEL UP! Level ${newLevel}!`, 'event', 'text-purple-600 font-bold');
      spawnFloatingText(`LEVEL UP!`, 'text-purple-600 font-bold text-lg');
      return true;
    }
    return false;
  }, [addLog, spawnFloatingText]);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (gameStarted && !hostDisconnected) {
      intervalId = setInterval(async () => {
        setPet(prev => {
            if (isWalking) {
                if (prev.energy <= 0) { setIsWalking(false); addLog(`${prev.name} is too tired!`, 'event', 'text-red-500'); return { ...prev, energy: 0 }; }
                return { ...prev, energy: Math.max(0, prev.energy - GAME_SETTINGS.ENERGY_DRAIN_WALKING), xp: prev.xp + GAME_SETTINGS.XP_PER_TICK_WALKING };
            } else {
                const regen = prev.energy < GAME_SETTINGS.SLEEP_THRESHOLD ? GAME_SETTINGS.ENERGY_REGEN_DEEP_SLEEP : GAME_SETTINGS.ENERGY_REGEN_IDLE;
                return { ...prev, energy: Math.min(prev.maxEnergy, prev.energy + regen) };
            }
        });
        
        if (isWalking && Math.random() < GAME_SETTINGS.EVENT_CHANCE && !isProcessingEvent) {
          setIsProcessingEvent(true);
          try {
            const evt = await generateWalkEvent(pet, Array.from(peers.values()));
            setPet(curr => {
              let next = { ...curr };
              next.energy = Math.min(next.maxEnergy, Math.max(0, next.energy + evt.deltaEnergy));
              next.happiness = Math.min(100, Math.max(0, next.happiness + evt.deltaHappiness));
              if (evt.itemFound) next.items = [...next.items, evt.itemFound];
              addLog(evt.message, 'event');
              checkLevelUp(next); return next;
            });
          } catch (e) {} finally { setIsProcessingEvent(false); }
        }
      }, GAME_SETTINGS.TICK_RATE_MS);
    }
    return () => clearInterval(intervalId);
  }, [isWalking, gameStarted, isProcessingEvent, pet, addLog, checkLevelUp, peers, hostDisconnected]);

  return (
    <div className={`min-h-screen flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative transition-colors duration-[2000ms] bg-gradient-to-b ${themeGradient}`}>
        <WorldBackground worldState={worldState} isNight={isNight} />
        {!gameStarted && (
            <StartScreen 
                inputName={inputName} setInputName={setInputName} 
                inputType={inputType} setInputType={setInputType} 
                gameMode={gameMode} setGameMode={setGameMode} 
                joinId={joinId} setJoinId={setJoinId} 
                savedRooms={savedRooms} handleClearHistory={() => setSavedRooms([])} 
                serverUrl={serverUrl} setServerUrl={setServerUrl} 
                currentShard={currentShard} playerId={playerId} 
                hasCopiedId={hasCopiedId} copyId={() => { navigator.clipboard.writeText(playerId); setHasCopiedId(true); setTimeout(()=>setHasCopiedId(false),2000); }} 
                handleStartGame={() => { if(!inputName) return; setGameStarted(true); }} 
                handleDeleteSave={() => { localStorage.removeItem('pawpaths_save_v1'); setPet(INITIAL_PET); setInputName(''); }} 
                hasSave={pet.name !== ''} styles={styles} isNight={isNight} 
            />
        )}
        {gameStarted && (
            <>
                <GameHeader 
                    gameMode={gameMode} currentShard={currentShard} 
                    localPeerCount={peers.size + 1} isPublicMode={isPublicMode} 
                    showFestivalMode={showFestivalMode} setShowFestivalMode={setShowFestivalMode} 
                    setShowZoneSelector={setShowZoneSelector} playerId={playerId} 
                    pet={pet} onExit={() => setGameStarted(false)} 
                    onShowHelp={() => setShowHelp(true)} styles={styles} 
                />
                <main className="flex-1 relative overflow-hidden">
                    <GroundMarkLayer marks={groundMarks} />
                    <PeerLayer peers={peers} playerId={playerId} onPeerClick={() => {}} showFestivalMode={showFestivalMode} />
                    <div className="absolute inset-0 pointer-events-none z-30">{floatingTexts.map(ft => (<div key={ft.id} className={`absolute font-bold text-lg animate-float-up ${ft.color}`} style={{ left: `${ft.x}%`, top: `${ft.y}%` }}>{ft.text}</div>))}</div>
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20">
                        {myReaction && <div className="absolute -top-12 text-4xl animate-bounce">{myReaction.emoji}</div>}
                        <PetAvatar type={pet.type} isWalking={isWalking} energy={pet.energy} />
                        <h2 className={`mt-4 text-2xl font-bold ${isNight ? 'text-white' : 'text-dark'}`}>{pet.name}</h2>
                    </div>
                    <GameControls 
                        pet={pet} isWalking={isWalking} setIsWalking={setIsWalking} 
                        showMarkMenu={showMarkMenu} setShowMarkMenu={setShowMarkMenu} 
                        sendMark={(t) => {
                            const mark: GroundMark = { id: Math.random().toString(), x: 50, y: 50, type: t, timestamp: Date.now(), creatorName: pet.name };
                            setGroundMarks(p => [...p, mark]);
                            broadcastMessage({ type: 'MARK', payload: mark });
                            setShowMarkMenu(false);
                        }} 
                        setShowShop={setShowShop} showChat={false} setShowChat={() => {}} 
                        unreadCount={unreadCount} styles={styles} 
                    />
                </main>
                {showShop && <ShopModal pet={pet} onClose={() => setShowShop(false)} onFeed={(f) => setPet(p => ({...p, energy: Math.min(p.maxEnergy, p.energy+f.energy)}))} styles={styles} />}
                {showHelp && <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowHelp(false)}><div className={`${styles.modalBgClass} p-6 rounded-2xl max-w-xs`}><h2>Game Tips</h2><p className="text-sm opacity-80 mt-2">Walk your pet to earn XP. Rest when energy is low. Marks last 5 minutes.</p></div></div>}
            </>
        )}
    </div>
  );
}
