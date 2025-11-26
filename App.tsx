
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Pet, PetType, EventType, LogEntry, RemotePeer, NetworkMessage, ChatMessage, GameMode, InteractionType, GroundMark, FoodItem, WorldState } from './types';
import { generateWalkEvent, chatWithPet } from './services/geminiService';
import { ProgressBar } from './components/ProgressBar';
import { PetAvatar } from './components/PetAvatar';
import { PET_DATA } from './petData';
import { Footprints, MapPin, Trophy, Zap, Heart, Play, Pause, ShoppingBag, Users, Send, MessageCircle, Check, Wifi, Copy, LogOut, Info, Globe, Trash2, History, TreePine, ArrowRightLeft, Coins, Store, X, Utensils, Save, WifiOff, Map as MapIcon, Compass, Hand, Smile, Eye, Gift, CloudDrizzle, BedDouble, Shovel, ChevronDown, Tag, Package, Moon, Sun, Cloud, Stars } from 'lucide-react';
import Peer, { DataConnection } from 'peerjs';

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

const GAME_TICK_MS = 3000; // 3 seconds per tick
const EVENT_CHANCE = 0.35; // 35% chance of event per tick
const CHANNEL_NAME = 'pawpaths_v1';
const BASE_LOBBY_ID = 'pawpaths-park-global-v2';
const MAX_PEERS_PER_SHARD = 8; // Soft limit for browser stability
const MARK_TTL_MS = 1000 * 60 * 5; // Marks last 5 minutes

// Visual Floating Text Interface
interface FloatingText {
    id: string;
    text: string;
    color: string; // Tailwind class
    x: number; // % relative to container
    y: number; // % relative to container
}

export default function App() {
  // Game State
  const [pet, setPet] = useState<Pet>(INITIAL_PET);
  const [isWalking, setIsWalking] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isProcessingEvent, setIsProcessingEvent] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showFestivalMode, setShowFestivalMode] = useState(false); // Visual-only mode
  
  // World State
  const [worldState, setWorldState] = useState<WorldState>({ timeOfDay: 'DAY', weather: 'CLEAR' });
  
  // Visual Effects State
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  // Multiplayer State
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.LOCAL);
  const [playerId] = useState(() => Math.random().toString(36).substring(2, 9)); // Shorter ID for ease
  const [peers, setPeers] = useState<Map<string, RemotePeer>>(new Map());
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0); // New: Unread messages
  const [hostDisconnected, setHostDisconnected] = useState(false);
  const [isPublicMode, setIsPublicMode] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('');
  
  // Interaction State
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [myReaction, setMyReaction] = useState<{emoji: string, timestamp: number} | null>(null);
  const [showMarkMenu, setShowMarkMenu] = useState(false);
  const [groundMarks, setGroundMarks] = useState<GroundMark[]>([]);
  
  // Sharding State
  const [currentShard, setCurrentShard] = useState(1);
  const [showZoneSelector, setShowZoneSelector] = useState(false);
  const [manualJumpInProgress, setManualJumpInProgress] = useState(false); // Track if user manually requested jump
  
  // Local/Network Refs
  const channelRef = useRef<BroadcastChannel | null>(null);
  const peerInstance = useRef<Peer | null>(null);
  const peerConnections = useRef<Map<string, DataConnection>>(new Map()); // For Host: ID -> Connection
  const hostConnection = useRef<DataConnection | null>(null); // For Client: -> Host Connection
  const wsRef = useRef<WebSocket | null>(null);
  const [serverUrl, setServerUrl] = useState('ws://localhost:8080');

  // Inputs for initial setup
  const [inputName, setInputName] = useState('');
  const [inputType, setInputType] = useState<PetType>(PetType.DOG);
  const [joinId, setJoinId] = useState('');
  const [savedRooms, setSavedRooms] = useState<string[]>([]);
  const [hasCopiedId, setHasCopiedId] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // --- ENVIRONMENT ENGINE ---
  useEffect(() => {
    const updateWorld = () => {
        const hour = new Date().getHours();
        let time: WorldState['timeOfDay'] = 'DAY';
        if (hour >= 5 && hour < 11) time = 'MORNING';
        else if (hour >= 11 && hour < 17) time = 'DAY';
        else if (hour >= 17 && hour < 20) time = 'DUSK';
        else time = 'NIGHT';

        setWorldState(prev => {
            if (prev.timeOfDay !== time) return { ...prev, timeOfDay: time };
            return prev;
        });
    };
    
    updateWorld();
    const timer = setInterval(updateWorld, 60000); // Check every minute
    return () => clearInterval(timer);
  }, []);

  const getWorldTheme = () => {
      switch (worldState.timeOfDay) {
          case 'MORNING': return 'from-orange-100 to-sky-200';
          case 'DAY': return 'from-sky-200 to-green-100';
          case 'DUSK': return 'from-indigo-200 to-orange-100';
          case 'NIGHT': return 'from-slate-900 via-purple-900 to-slate-800 text-white'; // Dark mode
      }
  };

  const isNight = worldState.timeOfDay === 'NIGHT';
  
  // Dynamic UI colors based on Night Mode
  const uiBgClass = isNight ? 'bg-slate-900/90 text-white border-slate-700' : 'bg-white/90 text-dark border-white';
  const modalBgClass = isNight ? 'bg-slate-800 text-white border-slate-700' : 'bg-white text-gray-800 border-white';
  const inputBgClass = isNight ? 'bg-slate-900 border-slate-600 text-white focus:border-blue-500' : 'bg-white border-gray-200 text-gray-800 focus:border-primary';
  const buttonSecondaryClass = isNight ? 'bg-slate-700 text-gray-200 hover:bg-slate-600' : 'bg-white text-gray-500 hover:bg-gray-100';

  // Reset unread count when chat opens
  useEffect(() => {
      if (showChat) setUnreadCount(0);
  }, [showChat]);

  // Load Save Data & History
  useEffect(() => {
    const savedData = localStorage.getItem('pawpaths_save_v1');
    if (savedData) {
        try {
            const parsed = JSON.parse(savedData);
            if (parsed.name) { // Basic validation
                setPet(parsed);
                setInputName(parsed.name);
                setInputType(parsed.type);
            }
        } catch (e) {
            console.error("Failed to load save", e);
        }
    }

    const savedHistory = localStorage.getItem('pawpaths_room_history');
    if (savedHistory) {
        try {
            setSavedRooms(JSON.parse(savedHistory));
        } catch(e) {
            console.error("Failed to load room history", e);
        }
    }
  }, []);

  // Auto-Save
  useEffect(() => {
    if (gameStarted && pet.name) {
        localStorage.setItem('pawpaths_save_v1', JSON.stringify(pet));
    }
  }, [pet, gameStarted]);

  // Helper to add logs
  const addLog = useCallback((text: string, type: LogEntry['type'] = 'info', color?: string) => {
    setLogs(prev => [...prev.slice(-49), { id: Date.now().toString() + Math.random(), text, type, color }]);
    
    // Increment unread if chat is closed and it's a message
    if ((type === 'chat' || type === 'event') && !showChat) {
         setUnreadCount(prev => prev + 1);
    }
  }, [showChat]);

  // Spawn Floating Text Helper
  const spawnFloatingText = useCallback((text: string, color: string) => {
      const id = Date.now().toString() + Math.random();
      // Randomize position slightly around center (50%, 40%)
      const x = 50 + (Math.random() * 20 - 10);
      const y = 40 + (Math.random() * 10 - 5);
      
      setFloatingTexts(prev => [...prev, { id, text, color, x, y }]);
      
      // Cleanup after animation
      setTimeout(() => {
          setFloatingTexts(prev => prev.filter(t => t.id !== id));
      }, 1500);
  }, []);

  // Auto-scroll logs
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, showChat]);

  // Copy ID Helper
  const copyId = () => {
    navigator.clipboard.writeText(playerId);
    setHasCopiedId(true);
    setTimeout(() => setHasCopiedId(false), 2000);
  };

  // Delete Save
  const handleDeleteSave = () => {
      if(confirm("Are you sure you want to delete your pet? This cannot be undone.")) {
          localStorage.removeItem('pawpaths_save_v1');
          setPet(INITIAL_PET);
          setInputName('');
          setInputType(PetType.DOG);
          alert("Save deleted.");
      }
  };

  // Clear History
  const handleClearHistory = () => {
    if (confirm("Clear your saved room history?")) {
        setSavedRooms([]);
        localStorage.removeItem('pawpaths_room_history');
    }
  };

  const [networkRetryCount, setNetworkRetryCount] = useState(0);

  const broadcastMessage = (msg: NetworkMessage) => {
    const lobbyId = `${BASE_LOBBY_ID}-shard-${currentShard}`;
    const isHost = (gameMode === GameMode.ONLINE_HOST) || (gameMode === GameMode.PUBLIC_LOBBY && peerInstance.current?.id === lobbyId);

    if (gameMode === GameMode.LOCAL && channelRef.current) {
        channelRef.current.postMessage(msg);
    } else if (gameMode === GameMode.ONLINE_SERVER && wsRef.current) {
        wsRef.current.send(JSON.stringify(msg));
    } else if (isHost) {
        peerConnections.current.forEach(c => { if(c.open) c.send(msg); });
    } else if (hostConnection.current?.open) {
        hostConnection.current.send(msg);
    }
  };

  // --- INTERACTION LOGIC ---
  const sendInteraction = (type: InteractionType, giftItem?: string) => {
      if (!selectedPeerId) return;
      
      let emoji = '👋';
      let text = 'waved at';
      let payload: any = {
          fromId: playerId,
          toId: selectedPeerId,
          type: type,
          emoji: emoji
      };

      if (type === InteractionType.PET) { emoji = '❤️'; text = 'petted'; }
      if (type === InteractionType.SNIFF) { emoji = '👃'; text = 'sniffed'; }
      if (type === InteractionType.PLAY) { emoji = '🌀'; text = 'spun around'; }
      if (type === InteractionType.NUZZLE) { emoji = '😻'; text = 'nuzzled'; }
      if (type === InteractionType.GIFT && giftItem) {
          // Look up food in the sender's current pet config (or search all if necessary)
          const currentMenu = PET_DATA[pet.type].foods;
          let itemDef = currentMenu.find(f => f.id === giftItem);
          
          if (!itemDef) {
              for (const pType of Object.values(PetType)) {
                  const found = PET_DATA[pType].foods.find(f => f.id === giftItem);
                  if (found) { itemDef = found; break; }
              }
          }

          if (!itemDef) itemDef = { id: giftItem, name: giftItem, cost: 0, energy: 0, happiness: 0, icon: '📦' };

          emoji = '🎁';
          text = `gifted a ${itemDef.name} to`;
          
          // Deduct item
          const invIdx = pet.items.findIndex(i => i.toLowerCase() === giftItem.toLowerCase());
          if (invIdx > -1) {
              setPet(prev => {
                  const newItems = [...prev.items];
                  newItems.splice(invIdx, 1);
                  return {...prev, items: newItems};
              });
          }

          const giftPayload = {
              fromId: playerId,
              toId: selectedPeerId,
              itemId: giftItem,
              itemName: itemDef.name,
              itemIcon: itemDef.icon
          };
          
          broadcastMessage({ type: 'GIFT', payload: giftPayload });
          addLog(`You gifted a ${itemDef.name} to ${peers.get(selectedPeerId)?.name}!`, 'event', 'text-pink-600');
          spawnFloatingText(`Sent Gift 🎁`, 'text-blue-500');
          setSelectedPeerId(null);
          return;
      }

      payload.emoji = emoji;

      const selectedPeerName = peers.get(selectedPeerId)?.name || 'someone';
      addLog(`You ${text} ${selectedPeerName}!`, 'event', 'text-pink-500');

      // Send via appropriate channel
      broadcastMessage({ type: 'INTERACT', payload: payload });
      
      setSelectedPeerId(null);
  };

  const handleIncomingInteraction = useCallback((payload: { fromId: string; toId: string; type: InteractionType; emoji: string }) => {
      if (payload.toId === playerId) {
          // It's for me!
          const sender = peers.get(payload.fromId);
          const senderName = sender ? sender.name : 'Someone';
          
          let action = 'waved at';
          if (payload.type === InteractionType.PET) action = 'petted';
          if (payload.type === InteractionType.SNIFF) action = 'sniffed';
          if (payload.type === InteractionType.PLAY) action = 'spun around for';
          if (payload.type === InteractionType.NUZZLE) action = 'nuzzled';
          
          addLog(`${senderName} ${action} you! ${payload.emoji}`, 'event', 'text-pink-600 font-bold bg-pink-50 border border-pink-200 p-1 rounded');
          
          // Show visual reaction
          setMyReaction({ emoji: payload.emoji, timestamp: Date.now() });
          setTimeout(() => setMyReaction(null), 3000);
          
          // Small happiness boost
          setPet(p => ({...p, happiness: Math.min(100, p.happiness + 3)}));
          spawnFloatingText(`+3 Happy`, 'text-pink-500');
      } else {
          // Not for me, update the peer who received it so we can see the emoji on them
          setPeers(prev => {
              const next = new Map(prev);
              const target = next.get(payload.toId);
              if (target) {
                  // Use explicit object copy instead of spread to avoid TS issues with potential undefined types
                  next.set(payload.toId, Object.assign({}, target, {
                      lastInteraction: { emoji: payload.emoji, timestamp: Date.now() } 
                  }));
              }
              return next;
          });
      }
  }, [peers, playerId, addLog, spawnFloatingText]);

  const handleIncomingGift = useCallback((payload: { fromId: string; toId: string; itemId: string; itemName: string; itemIcon: string }) => {
      if (payload.toId === playerId) {
          const sender = peers.get(payload.fromId);
          const senderName = sender ? sender.name : 'Someone';
          
          addLog(`🎁 ${senderName} sent you a ${payload.itemName}!`, 'event', 'text-purple-600 font-bold bg-purple-50 p-2 rounded border border-purple-200');
          
          setPet(prev => ({
              ...prev,
              items: [...prev.items, payload.itemId],
              happiness: Math.min(100, prev.happiness + 15)
          }));
          
          spawnFloatingText(`+15 Happy`, 'text-pink-600');
          spawnFloatingText(`Received ${payload.itemIcon}`, 'text-amber-500');

          setMyReaction({ emoji: '🎁', timestamp: Date.now() });
          setTimeout(() => setMyReaction(null), 3000);
      }
  }, [peers, playerId, addLog, spawnFloatingText]);

  // --- MARKING LOGIC ---
  const sendMark = (type: 'PAW' | 'SMELL' | 'DIG' | 'SLEEP') => {
      const x = Math.floor(Math.random() * 80) + 10;
      const y = Math.floor(Math.random() * 80) + 10;
      
      const mark: GroundMark = {
          id: Date.now().toString() + Math.random(),
          x, y, type,
          timestamp: Date.now(),
          creatorName: pet.name
      };
      
      // Update local
      setGroundMarks(prev => [...prev, mark]);
      // Broadcast
      broadcastMessage({ type: 'MARK', payload: mark });
      
      addLog(`You marked territory with ${type.toLowerCase()}.`, 'event', 'text-gray-500 text-xs');
      setShowMarkMenu(false);
  };
  
  const handleIncomingMark = useCallback((mark: GroundMark) => {
      setGroundMarks(prev => [...prev, mark]);
  }, []);

  // Clean up old marks
  useEffect(() => {
      const i = setInterval(() => {
          const now = Date.now();
          setGroundMarks(prev => prev.filter(m => now - m.timestamp < MARK_TTL_MS));
      }, 10000);
      return () => clearInterval(i);
  }, []);


  // --- MULTIPLAYER LOGIC ---
  useEffect(() => {
    if (!gameStarted) return;

    // 0. SERVER MODE
    if (gameMode === GameMode.ONLINE_SERVER) {
        const ws = new WebSocket(serverUrl);
        wsRef.current = ws;
        
        ws.onopen = () => {
            addLog(`Connected to MMO Server`, 'info', 'text-green-600');
            setConnectionStatus('MMO Server Connected');
        };

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                if (msg.type === 'STATE_SYNC') {
                     const newMap = new Map<string, RemotePeer>();
                     msg.payload.forEach((p: RemotePeer) => {
                         if (p.id !== playerId) newMap.set(p.id, p);
                     });
                     setPeers(newMap);
                } else if (msg.type === 'CHAT') {
                    addLog(`[${msg.payload.senderName}]: ${msg.payload.text}`, 'chat', 'text-blue-600 bg-blue-50 p-1 rounded-lg w-fit');
                } else if (msg.type === 'INTERACT') {
                    handleIncomingInteraction(msg.payload);
                } else if (msg.type === 'GIFT') {
                    handleIncomingGift(msg.payload);
                } else if (msg.type === 'MARK') {
                    handleIncomingMark(msg.payload);
                }
            } catch (e) { console.error(e); }
        };

        ws.onclose = () => {
             addLog(`Disconnected from Server`, 'event', 'text-red-500');
             setHostDisconnected(true);
        };

        return () => ws.close();
    }

    // 1. LOCAL MODE
    if (gameMode === GameMode.LOCAL) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      addLog('⚡ Local Mode: Connected to Neighborhood (Tabs Only)', 'info', 'text-gray-400 italic text-xs');

      ch.onmessage = (event: MessageEvent<NetworkMessage>) => {
        const msg = event.data;
        if (msg.type === 'HEARTBEAT') {
          const payload = msg.payload; 
          setPeers(prev => {
            const next = new Map<string, RemotePeer>(prev);
            const existing = next.get(payload.id);
            const interaction = existing?.lastInteraction && (Date.now() - existing.lastInteraction.timestamp < 3000) 
                ? existing.lastInteraction 
                : undefined;
            next.set(payload.id, { ...payload, lastSeen: Date.now(), lastInteraction: interaction });
            return next;
          });
        } else if (msg.type === 'CHAT') {
          addLog(`[${msg.payload.senderName}]: ${msg.payload.text}`, 'chat', 'text-blue-600 bg-blue-50 p-1 rounded-lg w-fit');
        } else if (msg.type === 'LEAVE') {
          setPeers(prev => {
            const next = new Map<string, RemotePeer>(prev);
            next.delete(msg.payload.id);
            return next;
          });
        } else if (msg.type === 'INTERACT') {
            handleIncomingInteraction(msg.payload);
        } else if (msg.type === 'GIFT') {
            handleIncomingGift(msg.payload);
        } else if (msg.type === 'MARK') {
            handleIncomingMark(msg.payload);
        }
      };

      return () => {
        ch.postMessage({ type: 'LEAVE', payload: { id: playerId } });
        ch.close();
      };
    }

    // 2. PEERJS MODES
    if (gameMode === GameMode.ONLINE_HOST || gameMode === GameMode.ONLINE_JOIN || gameMode === GameMode.PUBLIC_LOBBY) {
      
      const setupPeer = async () => {
        let myPeerId = playerId;
        let targetHostId = joinId;
        const lobbyId = `${BASE_LOBBY_ID}-shard-${currentShard}`;
        
        if (gameMode === GameMode.PUBLIC_LOBBY) {
            setConnectionStatus(`Checking Zone ${currentShard}...`);
            myPeerId = lobbyId;
        }

        const peer = new Peer(myPeerId);
        peerInstance.current = peer;

        peer.on('open', (id) => {
          if (gameMode === GameMode.PUBLIC_LOBBY) {
             if (id === lobbyId) {
                 addLog(`👑 You are the Host of Zone ${currentShard}!`, 'event', 'text-green-600 font-bold');
                 setConnectionStatus(`Hosting Zone ${currentShard}`);
                 setManualJumpInProgress(false);
             } else {
                 addLog(`Connected as ${id}`, 'info');
             }
          } else if (gameMode === GameMode.ONLINE_HOST) {
              addLog(`🌐 Online: Hosting Room ${id}`, 'info', 'text-green-600 font-bold');
          } else {
              addLog(`🌐 Online: You are ${id}`, 'info', 'text-green-600 font-bold');
          }

          if (gameMode === GameMode.ONLINE_JOIN && targetHostId) {
              connectToHost(peer, targetHostId);
          }
        });

        peer.on('error', (err: any) => {
            if (gameMode === GameMode.PUBLIC_LOBBY && (err.type === 'unavailable-id' || err.message.includes('ID'))) {
                addLog(`Zone ${currentShard} has a Ranger. Joining...`, 'info', 'text-gray-400 text-xs');
                setConnectionStatus(`Joining Zone ${currentShard}...`);
                peer.destroy();
                const clientPeer = new Peer(playerId); 
                peerInstance.current = clientPeer;
                clientPeer.on('open', () => {
                    connectToHost(clientPeer, lobbyId);
                });
                clientPeer.on('error', (e) => {
                    console.error("Client Peer Error", e);
                    addLog('Connection failed.', 'event', 'text-red-500');
                    if (manualJumpInProgress) setManualJumpInProgress(false);
                });
                return; 
            }
            console.error("Peer Error: ", err);
            if (manualJumpInProgress) {
                addLog(`Could not connect to Zone ${currentShard}`, 'event', 'text-red-500');
                setManualJumpInProgress(false);
            }
        });

        // INCOMING CONNECTIONS (If we are Host)
        peer.on('connection', (conn) => {
            if (peerConnections.current.size >= MAX_PEERS_PER_SHARD) {
                conn.on('open', () => {
                    conn.send({ type: 'CHAT', payload: { 
                        id: 'sys', senderName: 'System', 
                        text: 'Zone Full! Try another.', timestamp: Date.now() 
                    }});
                    setTimeout(() => conn.close(), 500);
                });
                return;
            }

            conn.on('open', () => {
                peerConnections.current.set(conn.peer, conn);
                addLog(`New walker joined!`, 'event', 'text-blue-500');
            });

            conn.on('data', (data: any) => {
                const msg = data as NetworkMessage;
                if (msg.type === 'HEARTBEAT') {
                    const payload = msg.payload; 
                    setPeers(prev => {
                        const next = new Map<string, RemotePeer>(prev);
                        const existing = next.get(payload.id);
                        const interaction = existing?.lastInteraction && (Date.now() - existing.lastInteraction.timestamp < 3000) 
                            ? existing.lastInteraction 
                            : undefined;
                        next.set(payload.id, { ...payload, lastSeen: Date.now(), lastInteraction: interaction });
                        return next;
                    });
                } else if (msg.type === 'CHAT') {
                    addLog(`[${msg.payload.senderName}]: ${msg.payload.text}`, 'chat', 'text-blue-600 bg-blue-50 p-1 rounded-lg w-fit');
                    peerConnections.current.forEach(c => { if (c.peer !== msg.payload.senderId) c.send(msg); });
                } else if (msg.type === 'INTERACT') {
                    handleIncomingInteraction(msg.payload);
                    peerConnections.current.forEach(c => { if (c.peer !== msg.payload.fromId) c.send(msg); });
                } else if (msg.type === 'GIFT') {
                    handleIncomingGift(msg.payload);
                    peerConnections.current.forEach(c => { if (c.peer !== msg.payload.fromId) c.send(msg); });
                } else if (msg.type === 'MARK') {
                    handleIncomingMark(msg.payload);
                    peerConnections.current.forEach(c => { if (c.peer !== msg.payload.creatorName) c.send(msg); }); 
                }
            });

            conn.on('close', () => {
                peerConnections.current.delete(conn.peer);
                setPeers(prev => {
                    const next = new Map<string, RemotePeer>(prev);
                    next.delete(conn.peer);
                    return next;
                });
            });
        });
      };

      // Connect Function
      const connectToHost = (p: Peer, hostId: string) => {
          addLog(`Connecting to ${hostId}...`, 'info');
          const conn = p.connect(hostId);
          hostConnection.current = conn;
          
          conn.on('open', () => {
             addLog(`✅ Connected to Zone ${currentShard}!`, 'event', 'text-green-600');
             setConnectionStatus(`Connected (Zone ${currentShard})`);
             setHostDisconnected(false); 
             setManualJumpInProgress(false); // Success!
          });
          
          conn.on('data', (data: any) => {
             const msg = data as NetworkMessage;
             if (msg.type === 'STATE_SYNC') {
                 const newMap = new Map<string, RemotePeer>();
                 msg.payload.forEach(p => {
                     if (p.id !== playerId) newMap.set(p.id, p);
                 });
                 setPeers(newMap);
             } else if (msg.type === 'CHAT') {
                 if (msg.payload.senderName === 'System' && msg.payload.text.includes('Full')) {
                     addLog('Zone full!', 'event', 'text-orange-500 font-bold');
                     return;
                 }
                 addLog(`[${msg.payload.senderName}]: ${msg.payload.text}`, 'chat', 'text-blue-600 bg-blue-50 p-1 rounded-lg w-fit');
             } else if (msg.type === 'INTERACT') {
                 handleIncomingInteraction(msg.payload);
             } else if (msg.type === 'GIFT') {
                 handleIncomingGift(msg.payload);
             } else if (msg.type === 'MARK') {
                 handleIncomingMark(msg.payload);
             }
          });

          conn.on('close', () => {
              if (gameMode === GameMode.PUBLIC_LOBBY) {
                  if (manualJumpInProgress) {
                       addLog(`Could not join Zone ${currentShard} (Full/Offline).`, 'event', 'text-red-500 font-bold');
                       setManualJumpInProgress(false);
                       setHostDisconnected(true);
                  } else {
                       addLog('Connection lost. Reconnecting...', 'event', 'text-orange-500');
                       setCurrentShard(prev => prev + 1);
                       setNetworkRetryCount(c => c + 1);
                  }
              } else {
                  addLog('❌ Disconnected from Host', 'event', 'text-red-500');
                  setHostDisconnected(true);
              }
          });
      };

      setupPeer();

      return () => {
          peerInstance.current?.destroy();
          setPeers(new Map());
          setConnectionStatus('');
      };
    }

  }, [gameMode, gameStarted, playerId, joinId, addLog, networkRetryCount, currentShard, handleIncomingInteraction, handleIncomingGift, handleIncomingMark, serverUrl]);


  // --- HEARTBEAT LOOP ---
  useEffect(() => {
    if (!gameStarted) return;

    const myState: RemotePeer = {
        id: playerId,
        name: pet.name,
        petType: pet.type,
        level: pet.level,
        isWalking: isWalking,
        lastSeen: Date.now(),
        lastInteraction: myReaction || undefined 
    };

    const interval = setInterval(() => {
        const lobbyId = `${BASE_LOBBY_ID}-shard-${currentShard}`;
        const isHost = (gameMode === GameMode.ONLINE_HOST) || 
                       (gameMode === GameMode.PUBLIC_LOBBY && peerInstance.current?.id === lobbyId);

        if (gameMode === GameMode.LOCAL && channelRef.current) {
             channelRef.current.postMessage({ type: 'HEARTBEAT', payload: myState });
        } 
        else if (gameMode === GameMode.ONLINE_SERVER && wsRef.current?.readyState === WebSocket.OPEN) {
             wsRef.current.send(JSON.stringify({ type: 'HEARTBEAT', payload: myState }));
        }
        else if (!isHost && hostConnection.current?.open) {
             hostConnection.current.send({ type: 'HEARTBEAT', payload: myState });
        } 
        else if (isHost) {
             setPeers(prev => {
                 const next = new Map<string, RemotePeer>(prev); 
                 const now = Date.now();
                 next.forEach((p, id) => {
                    if (now - p.lastSeen > 15000) next.delete(id);
                 });
                 // Clean up stale interactions
                 next.forEach((p, id) => {
                     if (p.lastInteraction && now - p.lastInteraction.timestamp > 4000) {
                         next.set(id, { ...p, lastInteraction: undefined });
                     }
                 });
                 next.set(playerId, myState); 
                 
                 const allPeersList = Array.from(next.values()) as RemotePeer[];
                 peerConnections.current.forEach(conn => {
                     if(conn.open) {
                         conn.send({ type: 'STATE_SYNC', payload: allPeersList });
                     }
                 });
                 return next;
             });
        }
    }, 1000); 

    return () => clearInterval(interval);
  }, [gameStarted, gameMode, playerId, pet, isWalking, currentShard, myReaction]);


  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim()) return;
    
    // Check for whisper
    if (chatInput.startsWith('/w ')) {
        const parts = chatInput.split(' ');
        if (parts.length >= 3) {
            const targetId = parts[1];
            const msgText = parts.slice(2).join(' ');
            
            if (peerInstance.current) {
                const conn = peerInstance.current.connect(targetId);
                conn.on('open', () => {
                    conn.send({ 
                        type: 'CHAT', 
                        payload: { 
                            id: Date.now().toString(), 
                            senderId: playerId, 
                            senderName: pet.name + " (Whisper)", 
                            text: msgText, 
                            timestamp: Date.now() 
                        } 
                    });
                    setTimeout(() => conn.close(), 1000); 
                });
                addLog(`(Whisper to ${targetId}): ${msgText}`, 'chat', 'text-pink-600 bg-pink-50 p-1 rounded-lg w-fit ml-auto');
            }
            setChatInput('');
            return;
        }
    }
    
    // Check for Pet Chat (Talk to my pet)
    if (chatInput.toLowerCase().includes(`@${pet.name.toLowerCase()}`)) {
        const userMsg = chatInput;
        addLog(`[Me]: ${userMsg}`, 'chat', 'text-dark font-medium bg-gray-100 p-1 rounded-lg w-fit ml-auto');
        setChatInput('');

        try {
            const reply = await chatWithPet(pet, userMsg);
            
            const petMsg: ChatMessage = {
                id: Date.now().toString(),
                senderId: playerId,
                senderName: `${pet.name} 🐾`,
                text: reply,
                timestamp: Date.now()
            };
            
            const lobbyId = `${BASE_LOBBY_ID}-shard-${currentShard}`;
            const isHost = (gameMode === GameMode.ONLINE_HOST) || 
                           (gameMode === GameMode.PUBLIC_LOBBY && peerInstance.current?.id === lobbyId);

            if (gameMode === GameMode.LOCAL && channelRef.current) {
                channelRef.current.postMessage({ type: 'CHAT', payload: petMsg });
            } else if (gameMode === GameMode.ONLINE_SERVER && wsRef.current) {
                wsRef.current.send(JSON.stringify({ type: 'CHAT', payload: petMsg }));
            } else if (isHost) {
                peerConnections.current.forEach(c => { if(c.open) c.send({ type: 'CHAT', payload: petMsg }); });
            } else if (hostConnection.current?.open) {
                hostConnection.current.send({ type: 'CHAT', payload: petMsg });
            }
            addLog(`[${pet.name} 🐾]: ${reply}`, 'chat', 'text-amber-700 font-bold bg-amber-50 p-1 rounded-lg w-fit');

        } catch(e) { console.error(e); }
        return;
    }

    const msg: ChatMessage = {
      id: Date.now().toString(),
      senderId: playerId,
      senderName: pet.name,
      text: chatInput,
      timestamp: Date.now()
    };

    const lobbyId = `${BASE_LOBBY_ID}-shard-${currentShard}`;
    const isHost = (gameMode === GameMode.ONLINE_HOST) || 
                   (gameMode === GameMode.PUBLIC_LOBBY && peerInstance.current?.id === lobbyId);

    if (gameMode === GameMode.LOCAL && channelRef.current) {
        channelRef.current.postMessage({ type: 'CHAT', payload: msg });
    } else if (gameMode === GameMode.ONLINE_SERVER && wsRef.current) {
        wsRef.current.send(JSON.stringify({ type: 'CHAT', payload: msg }));
    } else if (isHost) {
        peerConnections.current.forEach(c => { if(c.open) c.send({ type: 'CHAT', payload: msg }); });
    } else if (hostConnection.current?.open) {
        hostConnection.current.send({ type: 'CHAT', payload: msg });
    }
    
    addLog(`[Me]: ${chatInput}`, 'chat', 'text-dark font-medium bg-gray-100 p-1 rounded-lg w-fit ml-auto');
    setChatInput('');
  };

  const handleFeed = (food: FoodItem) => {
    const inventoryItemIndex = pet.items.findIndex(i => i.toLowerCase() === food.id.toLowerCase());
    
    if (inventoryItemIndex > -1) {
        const bonusHappiness = 10;
        setPet(prev => {
            const newItems = [...prev.items];
            newItems.splice(inventoryItemIndex, 1);
            return {
                ...prev,
                energy: Math.min(prev.maxEnergy, prev.energy + food.energy),
                happiness: Math.min(100, prev.happiness + food.happiness + bonusHappiness),
                items: newItems
            };
        });
        addLog(`Yum! ${pet.name} loved their saved ${food.name}! (+${bonusHappiness} Bonus Happiness)`, 'info', 'text-green-600 font-bold');
        spawnFloatingText(`+${bonusHappiness} Happy`, 'text-pink-500 font-bold');
    } else {
        if (pet.xp >= food.cost) {
             setPet(prev => ({
                ...prev,
                xp: prev.xp - food.cost,
                energy: Math.min(prev.maxEnergy, prev.energy + food.energy),
                happiness: Math.min(100, prev.happiness + food.happiness)
            }));
             addLog(`Bought ${food.name} for ${food.cost} XP.`, 'info', 'text-green-600');
             spawnFloatingText(`-${food.cost} XP`, 'text-red-400 text-xs');
             spawnFloatingText(`+${food.happiness} ❤️`, 'text-pink-500');
        } else {
             addLog(`Not enough XP to buy ${food.name}!`, 'event', 'text-red-500');
        }
    }
  };


  const handleStartGame = () => {
    if (!inputName.trim()) return;
    if (gameMode === GameMode.ONLINE_JOIN && !joinId) {
        alert("Please enter a Room ID to join.");
        return;
    }
    
    if (gameMode === GameMode.ONLINE_JOIN && joinId) {
        const newHistory = [joinId, ...savedRooms.filter(id => id !== joinId)].slice(0, 5); 
        setSavedRooms(newHistory);
        localStorage.setItem('pawpaths_room_history', JSON.stringify(newHistory));
    }

    if (gameMode === GameMode.PUBLIC_LOBBY) {
        setIsPublicMode(true);
    } else {
        setIsPublicMode(false);
    }

    setPet(prev => ({ ...prev, name: inputName, type: inputType }));
    setGameStarted(true);
    setHostDisconnected(false);
    addLog(`Welcome to PawPaths! ${inputName} is ready.`, 'info', 'text-green-700');
  };
  
  const handleExitGame = () => {
    if (confirm("Are you sure you want to exit?")) {
        setGameStarted(false);
        setIsWalking(false);
        setPeers(new Map());
        setLogs([]);
        setChatInput('');
        setHostDisconnected(false);
        setJoinId('');
        setConnectionStatus('');
        setIsPublicMode(false);
        if(peerInstance.current) peerInstance.current.destroy();
        if(wsRef.current) wsRef.current.close();
    }
  };

  const handleZoneChange = (zone: number) => {
      setManualJumpInProgress(true);
      setCurrentShard(zone);
      setNetworkRetryCount(c => c + 1); // Trigger useEffect
      setShowZoneSelector(false);
      setHostDisconnected(false);
      addLog(`Travelling to Zone ${zone}...`, 'info', 'text-blue-500');
  };

  const checkLevelUp = useCallback((currentPet: Pet) => {
    if (currentPet.xp >= currentPet.xpToNextLevel) {
      const overflow = currentPet.xp - currentPet.xpToNextLevel;
      const newLevel = currentPet.level + 1;
      setPet(p => ({
        ...p,
        level: newLevel,
        xp: overflow,
        xpToNextLevel: Math.floor(p.xpToNextLevel * 1.5),
        maxEnergy: p.maxEnergy + 10,
        energy: p.maxEnergy + 10
      }));
      addLog(`🎉 LEVEL UP! Level ${newLevel}!`, 'event', 'text-purple-600 font-bold');
      spawnFloatingText(`LEVEL UP!`, 'text-purple-600 font-bold text-lg');
      return true;
    }
    return false;
  }, [addLog, spawnFloatingText]);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;

    if (isWalking && gameStarted && !isProcessingEvent && !hostDisconnected) {
      intervalId = setInterval(async () => {
        setPet(prev => {
          if (prev.energy <= 0) {
            setIsWalking(false);
            addLog(`${prev.name} is too tired to walk.`, 'event', 'text-red-500');
            return prev;
          }
          return { ...prev, energy: Math.max(0, prev.energy - 2), xp: prev.xp + 5 };
        });

        if (Math.random() < EVENT_CHANCE) {
          setIsProcessingEvent(true); 
          try {
            const peerList: RemotePeer[] = (Array.from(peers.values()) as RemotePeer[]).filter((p) => p.id !== playerId);
            const evt = await generateWalkEvent(pet, peerList);
            
            setPet(currentPet => {
              let newPet = { ...currentPet };
              newPet.energy = Math.min(newPet.maxEnergy, Math.max(0, newPet.energy + evt.deltaEnergy));
              newPet.happiness = Math.min(100, Math.max(0, newPet.happiness + evt.deltaHappiness));
              if (evt.itemFound) newPet.items = [...newPet.items, evt.itemFound];
              
              let logColor = 'text-gray-700';
              if (evt.eventType === 'DANGER') logColor = 'text-red-600';
              if (evt.eventType === 'ITEM') logColor = 'text-amber-600';
              if (evt.eventType === 'SOCIAL') logColor = 'text-blue-600';

              addLog(`${evt.message}`, 'event', logColor);
              if (evt.eventType === 'SOCIAL' && evt.conversation) {
                setTimeout(() => addLog(`💬 ${evt.otherWalkerName}: "${evt.conversation}"`, 'chat', 'text-blue-800 italic bg-blue-50 p-1 rounded'), 500);
              }
              if (evt.itemFound) {
                  addLog(`🎁 Found: ${evt.itemFound}`, 'event', 'text-amber-700 font-bold');
                  spawnFloatingText(`Found ${evt.itemFound}`, 'text-amber-600');
              }
              
              if (evt.deltaEnergy > 0) spawnFloatingText(`+${evt.deltaEnergy} Energy`, 'text-yellow-600');
              if (evt.deltaEnergy < 0) spawnFloatingText(`${evt.deltaEnergy} Energy`, 'text-red-400');
              if (evt.deltaHappiness > 0) spawnFloatingText(`+${evt.deltaHappiness} Happy`, 'text-pink-500');
              if (evt.deltaHappiness < 0) spawnFloatingText(`${evt.deltaHappiness} Happy`, 'text-gray-500');

              checkLevelUp(newPet);
              return newPet;
            });
          } catch (err) {
            console.error(err);
          } finally {
            setIsProcessingEvent(false);
          }
        } else {
           setPet(p => { 
               checkLevelUp(p); 
               return p; 
           });
           spawnFloatingText(`+5 XP`, 'text-blue-500 text-xs');
        }
      }, GAME_TICK_MS);
    }
    return () => clearInterval(intervalId);
  }, [isWalking, gameStarted, isProcessingEvent, pet, addLog, checkLevelUp, peers, playerId, hostDisconnected, spawnFloatingText]);

  // Simulated global count logic
  const localPeerCount = Array.from(peers.values()).length + 1;
  const simulatedGlobalCount = isPublicMode ? Math.floor(localPeerCount * 12 + (Date.now() % 100)) : 0;

  // VISUAL GHOSTS FOR CROWD MODE
  const renderGhosts = () => {
      const ghostCount = 60;
      const ghosts = [];
      const types = Object.values(PetType);
      for(let i=0; i<ghostCount; i++) {
          const type = types[i % types.length];
          const style = {
              top: `${Math.random() * 80 + 10}%`,
              left: `${Math.random() * 90}%`,
              opacity: 0.3,
              animationDuration: `${10 + Math.random() * 20}s`,
              animationDelay: `${Math.random() * -10}s`,
          };
          ghosts.push(
              <div key={i} className={`absolute animate-bounce-slow float-${(i % 5) + 1} grayscale transition-all duration-1000`} style={style}>
                  <PetAvatar type={type} isWalking={true} energy={100} />
              </div>
          );
      }
      return <div className="absolute inset-0 pointer-events-none overflow-hidden">{ghosts}</div>;
  };
  
  // Render Sky Elements
  const renderSky = () => {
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

  // Peer Icon Config
  const getPeerIconConfig = (type: PetType) => {
      return PET_DATA[type] || PET_DATA[PetType.DOG];
  };

  // --- RENDER MAIN APP ---
  return (
    <div className={`min-h-screen flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative transition-colors duration-[2000ms] bg-gradient-to-b ${getWorldTheme()}`}>
        
        {/* GLOBAL SKY (Visible on Start Screen too!) */}
        {renderSky()}

        {/* --- START SCREEN --- */}
        {!gameStarted && (
            <div className="min-h-screen flex items-center justify-center p-4 z-10">
                <div className={`${modalBgClass} max-w-md w-full rounded-2xl shadow-2xl p-8 text-center border-b-8 border-primary overflow-y-auto max-h-[90vh] transition-colors duration-1000`}>
                <div className="flex justify-center mb-4">
                    <Footprints size={50} className="text-primary animate-bounce-slow" />
                </div>
                <h1 className="text-2xl font-bold mb-1">PawPaths</h1>
                <p className={`mb-4 text-sm ${isNight ? 'text-gray-400' : 'text-gray-500'}`}>Start your cozy walking adventure.</p>
                
                <div className="space-y-4 text-left">
                    <div>
                    <div className="flex justify-between items-center mb-1">
                        <label className={`text-sm font-bold ${isNight ? 'text-gray-300' : 'text-gray-700'}`}>Pet Name</label>
                        {pet.xp > 0 && (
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

                    <button 
                        onClick={handleStartGame}
                        disabled={!inputName || (gameMode === GameMode.ONLINE_JOIN && !joinId)}
                        className="w-full bg-primary hover:bg-green-500 text-white font-bold py-4 rounded-xl shadow-lg transform transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                    >
                        {gameMode === GameMode.ONLINE_JOIN ? 'Connect & Play' : 'Start Adventure'}
                    </button>
                </div>
                </div>
            </div>
        )}

        {/* --- GAME INTERFACE --- */}
        {gameStarted && (
            <>
                {/* Header */}
                <header className={`${uiBgClass} backdrop-blur p-3 shadow-sm z-10 flex justify-between items-center transition-colors duration-1000`}>
                    <div className="flex items-center gap-2">
                        <MapPin className="text-accent" size={20} />
                        <div className="flex flex-col">
                            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/10 rounded px-1" 
                                onClick={() => isPublicMode && setShowZoneSelector(true)}>
                                <span className="font-bold text-sm">
                                    {gameMode === GameMode.LOCAL ? 'Local' : 
                                    isPublicMode ? `Zone ${currentShard}` : 
                                    gameMode === GameMode.ONLINE_SERVER ? 'MMO' : 'Private'}
                                </span>
                                {isPublicMode && <Compass size={12} className="text-primary"/>}
                            </div>
                            {(gameMode !== GameMode.LOCAL) && (
                                <div className="flex items-center gap-1">
                                    <span className="text-[10px] bg-gray-100/20 px-1.5 py-0.5 rounded-full font-bold">
                                        {localPeerCount} Nearby
                                    </span>
                                </div>
                            )}
                            {isPublicMode && (
                                <div className="flex items-center gap-1 text-[10px] opacity-70 cursor-pointer hover:text-green-500" onClick={() => setShowFestivalMode(!showFestivalMode)}>
                                    <Users size={10} />
                                    <span>{showFestivalMode ? 'Crowd ON' : 'Crowd OFF'}</span>
                                </div>
                            )}
                            {!isPublicMode && gameMode === GameMode.ONLINE_HOST && (
                                <span className="text-[10px] opacity-60">ID: {playerId}</span>
                            )}
                        </div>
                    </div>
                    {/* XP & Help */}
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-3 mr-1">
                            <div className="flex items-center gap-1 bg-purple-500/20 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-lg text-xs font-bold">
                                <Coins size={12} />
                                <span>{pet.xp}</span>
                            </div>
                            <div className="flex items-center gap-1 bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 px-2 py-1 rounded-lg text-xs font-bold">
                                <Trophy size={12} />
                                <span>{pet.level}</span>
                            </div>
                        </div>
                        
                        <button 
                            onClick={handleExitGame}
                            title="Exit Game"
                            className="p-2 text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
                        >
                            <LogOut size={20} />
                        </button>

                        <button 
                            onClick={() => setShowHelp(true)}
                            className="p-2 opacity-60 hover:bg-white/20 rounded-full transition-colors"
                        >
                            <Info size={20} />
                        </button>
                    </div>
                </header>

                {/* Main Game Area */}
                <main className="flex-1 relative overflow-hidden">
                    
                    {/* Crowd Mode Visuals */}
                    {showFestivalMode && renderGhosts()}
                    
                    {/* Ground Marks Layer */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
                        {groundMarks.map(mark => (
                            <div key={mark.id} className="absolute text-gray-400/50 transition-opacity duration-1000" 
                                style={{ left: `${mark.x}%`, top: `${mark.y}%`, fontSize: '1.5rem' }}>
                                {mark.type === 'PAW' && <Footprints size={24} className="rotate-45"/>}
                                {mark.type === 'SMELL' && <CloudDrizzle size={24} className="text-green-800/40"/>}
                                {mark.type === 'DIG' && <div className="w-6 h-3 bg-stone-700/30 rounded-full"></div>}
                                {mark.type === 'SLEEP' && <div className="text-xs font-bold">Zzz</div>}
                            </div>
                        ))}
                    </div>

                    {/* Real Peers */}
                    <div className="absolute top-4 w-full px-4 z-10">
                        <div className="flex flex-wrap gap-4 justify-center opacity-80">
                            {(Array.from(peers.values()) as RemotePeer[]).map((peer) => {
                                const peerConfig = getPeerIconConfig(peer.petType);
                                const PeerIcon = peerConfig.Icon;
                                return (
                                    peer.id !== playerId && (
                                        <div key={peer.id} className="flex flex-col items-center animate-pulse transition-all duration-500 cursor-pointer group"
                                            onClick={() => setSelectedPeerId(peer.id)}
                                        >
                                            <div className="relative">
                                                <div className="w-12 h-12 bg-white/50 rounded-full flex items-center justify-center border-2 border-white/60 backdrop-blur-sm group-hover:border-primary group-hover:bg-white transition-colors">
                                                    {PeerIcon && <PeerIcon size={20} className={peerConfig.colorClass}/>}
                                                </div>
                                                {/* Interaction Reaction */}
                                                {peer.lastInteraction && (Date.now() - peer.lastInteraction.timestamp < 3000) && (
                                                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xl animate-bounce">
                                                        {peer.lastInteraction.emoji}
                                                    </div>
                                                )}
                                                {peer.isWalking && (
                                                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border border-white"></div>
                                                )}
                                            </div>
                                            <span className="text-[10px] font-bold text-gray-600 mt-1 bg-white/60 px-1 rounded">{peer.name}</span>
                                        </div>
                                    )
                                );
                            })}
                        </div>
                    </div>

                    {/* Floating Text Layer */}
                    <div className="absolute inset-0 pointer-events-none z-30">
                        {floatingTexts.map(ft => (
                            <div 
                                key={ft.id} 
                                className={`absolute font-bold text-lg animate-float-up ${ft.color}`}
                                style={{ left: `${ft.x}%`, top: `${ft.y}%` }}
                            >
                                {ft.text}
                            </div>
                        ))}
                    </div>

                    {/* Central Avatar */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20">
                        {myReaction && (
                            <div className="absolute -top-12 text-4xl animate-bounce transition-all">
                                {myReaction.emoji}
                            </div>
                        )}
                        {/* Halo for Night Mode */}
                        <div className={`relative ${isNight ? 'drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]' : ''}`}>
                            <PetAvatar type={pet.type} isWalking={isWalking} energy={pet.energy} />
                        </div>
                        <div className="mt-4 text-center">
                            <h2 className={`text-2xl font-bold ${isNight ? 'text-white' : 'text-dark'}`}>{pet.name}</h2>
                            <p className={`text-sm font-medium ${isNight ? 'text-blue-200' : 'text-gray-500'}`}>Level {pet.level} {PET_DATA[pet.type]?.label}</p>
                        </div>
                    </div>

                    {/* Action Bar */}
                    <div className="absolute bottom-24 left-0 right-0 flex justify-center gap-4 px-6 items-end z-20">
                        <button 
                            onClick={() => setShowMarkMenu(!showMarkMenu)}
                            className={`p-3 rounded-full shadow-lg transition active:scale-95 border-2 ${showMarkMenu ? 'bg-amber-100 border-amber-400 text-amber-700' : buttonSecondaryClass}`}
                        >
                            <MapIcon size={20} />
                        </button>
                        {showMarkMenu && (
                            <div className={`absolute bottom-16 left-8 rounded-xl shadow-xl p-2 flex gap-2 animate-bounce-slow flex-col ${modalBgClass}`}>
                                <button onClick={() => sendMark('PAW')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><Footprints size={14}/> Paw</button>
                                <button onClick={() => sendMark('SMELL')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><CloudDrizzle size={14}/> Scent</button>
                                <button onClick={() => sendMark('DIG')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><Shovel size={14}/> Dig</button>
                                <button onClick={() => sendMark('SLEEP')} className="p-2 hover:bg-white/10 rounded text-xs flex gap-2 items-center"><BedDouble size={14}/> Nap</button>
                            </div>
                        )}

                        <button 
                            onClick={() => setIsWalking(!isWalking)}
                            className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold shadow-lg transform transition active:scale-95 ${isWalking ? 'bg-yellow-400 text-yellow-900 hover:bg-yellow-300' : pet.energy < 10 ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-primary text-white hover:bg-green-500'}`}
                            disabled={!isWalking && pet.energy < 10}
                        >
                            {isWalking ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                            {isWalking ? 'Rest' : (pet.energy < 30 ? 'Sleep' : 'Walk')}
                        </button>
                        
                        <button 
                            onClick={() => setShowShop(true)}
                            className={`p-3 rounded-full shadow-lg transition active:scale-95 relative ${buttonSecondaryClass}`}
                        >
                            <ShoppingBag size={24} />
                            {pet.items.length > 0 && (
                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                                    {pet.items.length}
                                </span>
                            )}
                        </button>

                        <button 
                            onClick={() => setShowChat(!showChat)}
                            className={`p-3 rounded-full shadow-lg transition active:scale-95 relative ${showChat ? 'bg-blue-500 text-white' : buttonSecondaryClass}`}
                        >
                            <MessageCircle size={24} />
                            {!showChat && unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold animate-pulse">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                    </div>

                    <div className={`absolute bottom-0 w-full backdrop-blur p-4 pb-6 rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.05)] border-t z-20 transition-colors duration-1000 ${uiBgClass}`}>
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <ProgressBar 
                                    label="Energy" 
                                    value={pet.energy} 
                                    max={pet.maxEnergy} 
                                    colorClass={pet.energy < 30 ? 'bg-red-400' : 'bg-yellow-400'} 
                                    icon={<Zap size={14} className="text-yellow-600"/>}
                                />
                            </div>
                            <div className="flex-1">
                                <ProgressBar 
                                    label="Happiness" 
                                    value={pet.happiness} 
                                    max={100} 
                                    colorClass="bg-pink-400"
                                    icon={<Heart size={14} className="text-pink-600"/>}
                                />
                            </div>
                        </div>
                    </div>
                </main>

                {/* Interaction Modal */}
                {selectedPeerId && (
                    <div className="absolute inset-0 bg-black/20 z-40 flex items-center justify-center p-4" onClick={() => setSelectedPeerId(null)}>
                        <div className={`${modalBgClass} rounded-2xl shadow-xl p-4 animate-bounce-slow max-w-sm w-full`} onClick={e => e.stopPropagation()}>
                            <div className="text-center font-bold mb-1">
                                Interact with {peers.get(selectedPeerId)?.name}
                            </div>
                            <div className="text-center text-xs opacity-60 mb-4">What would you like to do?</div>
                            
                            <div className="grid grid-cols-3 gap-3 mb-4">
                                <button onClick={() => sendInteraction(InteractionType.WAVE)} className="flex flex-col items-center gap-1 p-3 bg-blue-50 hover:bg-blue-100 rounded-xl transition text-blue-600">
                                    <Hand size={24} />
                                    <span className="text-xs font-bold">Wave</span>
                                </button>
                                <button onClick={() => sendInteraction(InteractionType.PET)} className="flex flex-col items-center gap-1 p-3 bg-pink-50 hover:bg-pink-100 rounded-xl transition text-pink-600">
                                    <Heart size={24} />
                                    <span className="text-xs font-bold">Pet</span>
                                </button>
                                <button onClick={() => sendInteraction(InteractionType.SNIFF)} className="flex flex-col items-center gap-1 p-3 bg-amber-50 hover:bg-amber-100 rounded-xl transition text-amber-600">
                                    <Eye size={24} />
                                    <span className="text-xs font-bold">Sniff</span>
                                </button>
                                <button onClick={() => sendInteraction(InteractionType.PLAY)} className="flex flex-col items-center gap-1 p-3 bg-green-50 hover:bg-green-100 rounded-xl transition text-green-600">
                                    <Play size={24} />
                                    <span className="text-xs font-bold">Play</span>
                                </button>
                                <button onClick={() => sendInteraction(InteractionType.NUZZLE)} className="flex flex-col items-center gap-1 p-3 bg-rose-50 hover:bg-rose-100 rounded-xl transition text-rose-600">
                                    <Smile size={24} />
                                    <span className="text-xs font-bold">Nuzzle</span>
                                </button>
                            </div>

                            <div className="border-t border-gray-100/20 pt-3">
                                <h4 className="text-xs font-bold opacity-70 mb-2 flex gap-1 items-center"><Gift size={12}/> Send a Gift</h4>
                                {pet.items.length === 0 ? (
                                    <div className="text-center text-xs opacity-50 italic py-2">Your inventory is empty.</div>
                                ) : (
                                    <div className="flex gap-2 overflow-x-auto pb-2">
                                        {Array.from(new Set(pet.items)).map(itemId => {
                                            // Try to find the item definition in the pet's config, OR any config if gifted from elsewhere
                                            let itemDef = PET_DATA[pet.type].foods.find(f => f.id === itemId);
                                            if (!itemDef) {
                                                for(const t of Object.values(PetType)) {
                                                    itemDef = PET_DATA[t].foods.find(f => f.id === itemId);
                                                    if(itemDef) break;
                                                }
                                            }
                                            if (!itemDef) itemDef = { id: itemId, name: itemId, cost: 0, energy: 0, happiness: 0, icon: '📦' };

                                            return (
                                                <button 
                                                    key={itemId}
                                                    onClick={() => sendInteraction(InteractionType.GIFT, itemId)}
                                                    className="flex-shrink-0 w-12 h-12 bg-gray-50/10 border border-gray-200/50 rounded-lg flex items-center justify-center text-xl hover:bg-green-500/20"
                                                    title={itemDef.name}
                                                >
                                                    {itemDef.icon}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {showChat && (
                    <div className={`absolute top-16 right-4 w-64 h-48 backdrop-blur shadow-xl rounded-xl flex flex-col border z-30 ${uiBgClass}`}>
                        <div className="flex-1 p-2 overflow-y-auto text-xs space-y-2" ref={scrollRef}>
                            {logs.length === 0 && <p className="opacity-40 text-center mt-4 italic">No events yet...</p>}
                            {logs.map((log) => (
                                <div key={log.id} className={`break-words ${log.type === 'chat' ? 'text-right' : 'text-left'}`}>
                                    <span className={`inline-block px-2 py-1 rounded ${log.color || 'opacity-80'}`}>
                                        {log.text}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <form onSubmit={handleSendMessage} className="p-2 border-t border-gray-100/20 flex gap-1">
                            <input 
                                type="text" 
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder={`Chat or @${pet.name}...`}
                                className="flex-1 px-2 py-1 text-xs rounded bg-gray-100/20 border border-gray-200/20 focus:outline-blue-400 text-inherit placeholder-gray-400"
                            />
                            <button type="submit" className="p-1.5 bg-blue-500 text-white rounded hover:bg-blue-600">
                                <Send size={12} />
                            </button>
                        </form>
                    </div>
                )}

                {showShop && (
                    <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                        <div className={`${modalBgClass} rounded-2xl w-full max-w-sm p-4 max-h-[80vh] overflow-y-auto`}>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold flex items-center gap-2"><Store className="text-orange-500"/> Pet Shop</h2>
                                <button onClick={() => setShowShop(false)} className="opacity-50 hover:opacity-100"><X size={24}/></button>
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
                                                    onClick={() => handleFeed(food)}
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
                                                    onClick={() => handleFeed(itemDef!)}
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
                )}

                {showZoneSelector && (
                    <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                        <div className={`${modalBgClass} rounded-2xl w-full max-w-sm p-6 shadow-2xl relative`}>
                            <button onClick={() => setShowZoneSelector(false)} className="absolute top-4 right-4 opacity-50 hover:opacity-100"><X size={20}/></button>
                            
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-primary">
                                <MapIcon className="text-primary" /> Zone Travel
                            </h2>
                            <p className="text-sm opacity-60 mb-4">Jump to a specific parallel universe. <br/>Lower numbers (1-10) are usually crowded.</p>
                            
                            <div className="grid grid-cols-4 gap-2 mb-4">
                                {[1, 2, 3, 4, 10, 50, 100, 999].map(z => (
                                    <button 
                                        key={z} 
                                        onClick={() => handleZoneChange(z)}
                                        className={`p-2 rounded border border-gray-200/20 hover:border-primary text-sm font-bold ${currentShard === z ? 'bg-primary text-white' : 'bg-gray-100/10'}`}
                                    >
                                        #{z}
                                    </button>
                                ))}
                            </div>

                            <div className="flex gap-2">
                                <input 
                                    type="number" 
                                    min="1"
                                    max="10000"
                                    placeholder="Custom Zone ID..."
                                    className={`flex-1 p-2 border rounded focus:border-primary outline-none ${inputBgClass}`}
                                    onKeyDown={(e) => {
                                        if(e.key === 'Enter') {
                                            const val = parseInt((e.target as HTMLInputElement).value);
                                            if(val > 0) handleZoneChange(val);
                                        }
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {showHelp && (
                    <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                        <div className={`${modalBgClass} rounded-2xl w-full max-w-sm p-6 shadow-2xl relative`}>
                            <button onClick={() => setShowHelp(false)} className="absolute top-4 right-4 opacity-50 hover:opacity-100"><X size={20}/></button>
                            
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <Info className="text-blue-500" /> How to Play
                            </h2>
                            
                            <div className="space-y-4 text-sm opacity-80 max-h-[60vh] overflow-y-auto pr-2">
                                <section>
                                    <h3 className="font-bold flex items-center gap-1 mb-1"><Utensils size={14}/> Food & Inventory</h3>
                                    <p>Walk to earn XP and find items. Use XP to buy premium food in the shop. <br/>
                                    <span className="text-green-600 font-bold">Tip:</span> If you find food (like a bone) during a walk, feeding it gives a Happiness Bonus!</p>
                                </section>

                                <section>
                                    <h3 className="font-bold flex items-center gap-1 mb-1"><Users size={14}/> Multiplayer</h3>
                                    <ul className="list-disc pl-4 space-y-1">
                                        <li><strong>Public Park:</strong> Join a global infinite world. Click "Zone X" at the top to travel to other shards.</li>
                                        <li><strong>Mark Territory:</strong> Use the <MapIcon size={10} className="inline"/> icon to leave paw prints or smells for others to find!</li>
                                        <li><strong>Gifting:</strong> Click on another pet to send them items from your inventory.</li>
                                        <li><strong>Interactions:</strong> Wave, Play, or Nuzzle with other pets to spread happiness.</li>
                                        <li><strong>Talk to Pet:</strong> Type <code>@Name Hello</code> in chat to talk to your pet!</li>
                                    </ul>
                                </section>
                            </div>
                        </div>
                    </div>
                )}
                
                {hostDisconnected && (
                    <div className="absolute inset-0 bg-black/80 z-[60] flex items-center justify-center p-6 text-center backdrop-blur-md">
                        <div className={`${modalBgClass} p-6 rounded-2xl shadow-2xl max-w-xs animate-bounce-slow`}>
                            <WifiOff size={48} className="text-red-500 mx-auto mb-4"/>
                            <h2 className="text-xl font-bold mb-2">Connection Issue</h2>
                            <p className="opacity-60 text-sm mb-6">
                                {manualJumpInProgress 
                                    ? `Zone ${currentShard} is full or unavailable.` 
                                    : "Lost connection to the park."}
                            </p>
                            
                            {manualJumpInProgress ? (
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => handleZoneChange(currentShard + 1)} // Try next one
                                        className="flex-1 py-2 bg-blue-500 text-white font-bold rounded-xl shadow-lg hover:bg-blue-600 text-xs"
                                    >
                                        Try Zone {currentShard + 1}
                                    </button>
                                    <button 
                                        onClick={() => { setHostDisconnected(false); setManualJumpInProgress(false); setShowZoneSelector(true); }}
                                        className="flex-1 py-2 bg-gray-200 text-gray-700 font-bold rounded-xl shadow-lg hover:bg-gray-300 text-xs"
                                    >
                                        Pick Other
                                    </button>
                                </div>
                            ) : (
                                <button 
                                    onClick={handleExitGame}
                                    className="w-full py-3 bg-red-500 text-white font-bold rounded-xl shadow-lg hover:bg-red-600"
                                >
                                    Return to Menu
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </>
        )}
    </div>
  );
}
