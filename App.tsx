
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Pet, PetType, LogEntry, RemotePeer, NetworkMessage, GameMode, GroundMark } from './types';
import { generateWalkEvent } from './services/geminiService';
import { savePetData, loadPetData, hasSave, deleteSave } from './services/storageService';
import { PetAvatar } from './components/PetAvatar';
import { PET_DATA } from './petData';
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

interface FloatingText {
    id: string;
    text: string;
    color: string;
    x: number;
    y: number;
}

export default function App() {
  const { themeGradient, worldState, isNight, styles } = useEnvironment();

  const [pet, setPet] = useState<Pet>(INITIAL_PET);
  const [isWalking, setIsWalking] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.LOCAL);
  const [playerId] = useState(() => Math.random().toString(36).substring(2, 9));
  const [peers, setPeers] = useState<Map<string, RemotePeer>>(new Map());
  const [groundMarks, setGroundMarks] = useState<GroundMark[]>([]);
  const [saveExists, setSaveExists] = useState(() => hasSave());

  // Interaction states
  const [showShop, setShowShop] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showMarkMenu, setShowMarkMenu] = useState(false);

  // Connection refs
  const channelRef = useRef<BroadcastChannel | null>(null);
  const peerConnections = useRef<Map<string, DataConnection>>(new Map());

  // Input states
  const [inputName, setInputName] = useState('');
  const [inputType, setInputType] = useState<PetType>(PetType.DOG);
  const [joinId, setJoinId] = useState('');

  // Stable refs for game loop
  const petRef = useRef(pet);
  const isWalkingRef = useRef(isWalking);
  const peersRef = useRef(peers);
  const isProcessingRef = useRef(false);

  useEffect(() => { petRef.current = pet; }, [pet]);
  useEffect(() => { isWalkingRef.current = isWalking; }, [isWalking]);
  useEffect(() => { peersRef.current = peers; }, [peers]);

  // Auto-save pet data when it changes (only if game is started)
  useEffect(() => {
    if (gameStarted && pet.name) {
      savePetData(pet);
      setSaveExists(true);
    }
  }, [pet, gameStarted]);

  // Handle continuing from saved game
  const handleContinueGame = useCallback(() => {
    const savedPet = loadPetData();
    if (savedPet) {
      setPet(savedPet);
      setInputName(savedPet.name);
      setInputType(savedPet.type);
      setGameStarted(true);
    }
  }, []);

  // Handle starting a new game
  const handleStartGame = useCallback(() => {
    if (inputName) {
      setPet({
        ...INITIAL_PET,
        name: inputName,
        type: inputType,
      });
      setGameStarted(true);
    }
  }, [inputName, inputType]);

  // Handle deleting save
  const handleDeleteSave = useCallback(() => {
    deleteSave();
    setSaveExists(false);
  }, []);

  const addLog = useCallback((text: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev.slice(-19), { id: Math.random().toString(), text, type }]);
  }, []);

  const spawnFloatingText = useCallback((text: string, color: string) => {
      const id = Math.random().toString();
      setFloatingTexts(prev => [...prev, { id, text, color, x: 50, y: 40 }]);
      setTimeout(() => setFloatingTexts(p => p.filter(t => t.id !== id)), 1500);
  }, []);

  const broadcastMessage = (msg: NetworkMessage) => {
    if (gameMode === GameMode.LOCAL && channelRef.current) {
        channelRef.current.postMessage(msg);
    } else {
        peerConnections.current.forEach(c => { if(c.open) c.send(msg); });
    }
  };

  const onReceiveData = useCallback((msg: NetworkMessage) => {
    if (msg.type === 'HEARTBEAT') {
        const p = msg.payload;
        setPeers(prev => {
            const next = new Map(prev);
            next.set(p.id, Object.assign({}, p, { lastSeen: Date.now() }));
            return next;
        });
    } else if (msg.type === 'MARK') {
        setGroundMarks(prev => [...prev.slice(-20), msg.payload]);
    }
  }, []);

  // Networking Lifecycle
  useEffect(() => {
    if (!gameStarted) return;
    if (gameMode === GameMode.LOCAL) {
        channelRef.current = new BroadcastChannel(CHANNEL_NAME);
        channelRef.current.onmessage = (e) => onReceiveData(e.data);
        return () => channelRef.current?.close();
    } else {
        const peer = gameMode === GameMode.ONLINE_HOST ? new Peer(playerId) : new Peer();
        peer.on('open', () => {
            if (gameMode === GameMode.ONLINE_JOIN && joinId) {
                const conn = peer.connect(joinId);
                conn.on('open', () => peerConnections.current.set(joinId, conn));
                conn.on('data', (data) => onReceiveData(data as NetworkMessage));
            }
        });
        peer.on('connection', (conn) => {
            peerConnections.current.set(conn.peer, conn);
            conn.on('data', (data) => onReceiveData(data as NetworkMessage));
        });
        return () => peer.destroy();
    }
  }, [gameStarted, gameMode, joinId, playerId, onReceiveData]);

  // Unified Game Loop
  useEffect(() => {
    if (!gameStarted) return;
    const intervalId = setInterval(async () => {
        // 1. Energy & XP logic
        setPet(prev => {
            if (isWalkingRef.current) {
                if (prev.energy <= 0) { setIsWalking(false); return prev; }
                return Object.assign({}, prev, { 
                    energy: Math.max(0, prev.energy - GAME_SETTINGS.ENERGY_DRAIN_WALKING),
                    xp: prev.xp + GAME_SETTINGS.XP_PER_TICK_WALKING 
                });
            }
            return Object.assign({}, prev, { 
                energy: Math.min(prev.maxEnergy, prev.energy + GAME_SETTINGS.ENERGY_REGEN_IDLE) 
            });
        });

        // 2. Random AI Events
        if (isWalkingRef.current && Math.random() < GAME_SETTINGS.EVENT_CHANCE && !isProcessingRef.current) {
            isProcessingRef.current = true;
            try {
                const evt = await generateWalkEvent(petRef.current, Array.from(peersRef.current.values()));
                setPet(curr => {
                    const next = Object.assign({}, curr);
                    next.energy = Math.min(next.maxEnergy, Math.max(0, next.energy + (evt.deltaEnergy || 0)));
                    next.happiness = Math.min(100, Math.max(0, next.happiness + (evt.deltaHappiness || 0)));
                    if (evt.itemFound) next.items = [...next.items, evt.itemFound];
                    addLog(evt.message, 'event');
                    return next;
                });
            } finally { isProcessingRef.current = false; }
        }

        // 3. Network Heartbeat
        broadcastMessage({
            type: 'HEARTBEAT',
            payload: { 
                id: playerId, name: petRef.current.name, petType: petRef.current.type, 
                level: petRef.current.level, isWalking: isWalkingRef.current, lastSeen: Date.now() 
            }
        });

        // 4. Cleanup old peers
        setPeers(prev => {
            const next = new Map(prev);
            const now = Date.now();
            next.forEach((v, k) => { if (now - v.lastSeen > 10000) next.delete(k); });
            return next;
        });

    }, GAME_SETTINGS.TICK_RATE_MS);

    return () => clearInterval(intervalId);
  }, [gameStarted, playerId, addLog]);

  return (
    <div className={`min-h-screen flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative transition-colors duration-1000 bg-gradient-to-b ${themeGradient}`}>
        <WorldBackground worldState={worldState} isNight={isNight} />
        {!gameStarted ? (
            <StartScreen
                inputName={inputName} setInputName={setInputName}
                inputType={inputType} setInputType={setInputType}
                gameMode={gameMode} setGameMode={setGameMode}
                joinId={joinId} setJoinId={setJoinId}
                savedRooms={[]} handleClearHistory={() => {}}
                serverUrl="" setServerUrl={() => {}}
                currentShard={1} playerId={playerId}
                hasCopiedId={false} copyId={() => navigator.clipboard.writeText(playerId)}
                handleStartGame={handleStartGame}
                handleContinueGame={handleContinueGame}
                handleDeleteSave={handleDeleteSave} hasSave={saveExists}
                styles={styles} isNight={isNight}
            />
        ) : (
            <>
                <GameHeader 
                    gameMode={gameMode} currentShard={1} localPeerCount={peers.size + 1} 
                    isPublicMode={false} showFestivalMode={false} setShowFestivalMode={()=>{}} 
                    setShowZoneSelector={()=>{}} playerId={playerId} pet={pet} 
                    onExit={() => setGameStarted(false)} onShowHelp={() => setShowHelp(true)} styles={styles} 
                />
                <main className="flex-1 relative">
                    <GroundMarkLayer marks={groundMarks} />
                    <PeerLayer peers={peers} playerId={playerId} onPeerClick={()=>{}} showFestivalMode={false} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                        <PetAvatar type={pet.type} isWalking={isWalking} energy={pet.energy} />
                        <h2 className="mt-4 text-2xl font-bold">{pet.name}</h2>
                    </div>
                    {floatingTexts.map(ft => <div key={ft.id} className={`absolute font-bold animate-float-up ${ft.color}`} style={{left:`${ft.x}%`, top:`${ft.y}%`}}>{ft.text}</div>)}
                </main>
                <GameControls 
                    pet={pet} isWalking={isWalking} setIsWalking={setIsWalking} 
                    showMarkMenu={showMarkMenu} setShowMarkMenu={setShowMarkMenu} 
                    sendMark={(t) => {
                        const m: GroundMark = { id: Math.random().toString(), x: 50, y: 50, type: t, timestamp: Date.now(), creatorName: pet.name };
                        setGroundMarks(p => [...p, m]);
                        broadcastMessage({ type: 'MARK', payload: m });
                        setShowMarkMenu(false);
                    }} 
                    setShowShop={setShowShop} showChat={false} setShowChat={()=>{}} unreadCount={0} styles={styles} 
                />
                {showShop && <ShopModal pet={pet} onClose={() => setShowShop(false)} onFeed={(f) => {
                    setPet(p => Object.assign({}, p, { energy: Math.min(p.maxEnergy, p.energy + f.energy), happiness: Math.min(100, p.happiness + f.happiness) }));
                    spawnFloatingText(`Yum! +${f.energy}E`, 'text-green-500');
                }} styles={styles} />}
                {showHelp && <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setShowHelp(false)}><div className={`${styles.modalBgClass} p-6 rounded-2xl max-w-xs`}><h2>Game Tips</h2><p className="mt-2 text-sm">Walk to earn XP. Rest when tired. Meet others online!</p></div></div>}
            </>
        )}
    </div>
  );
}
