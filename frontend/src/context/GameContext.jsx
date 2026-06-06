import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { createRoom as apiCreateRoom } from '../services/api';
import { playSuccess, playFailure, setMuteStatus } from '../utils/audio';
import { useAuth } from './AuthContext';

const GameContext = createContext();

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }
  return context;
};

export const GameProvider = ({ children }) => {
  const { user } = useAuth();
  const [roomCode, setRoomCode] = useState(() => sessionStorage.getItem('game_room_code'));
  const [username, setUsername] = useState(() => sessionStorage.getItem('game_username') || '');
  const usernameRef = useRef('');
  const [avatar, setAvatar] = useState(() => sessionStorage.getItem('game_avatar') || '🐼');
  const [users, setUsers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionDrawnAt, setQuestionDrawnAt] = useState(null);
  const [currentQuestionPlayerId, setCurrentQuestionPlayerId] = useState(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinTargetType, setSpinTargetType] = useState(null);
  const [logs, setLogs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeReactions, setActiveReactions] = useState([]);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentTurnId, setCurrentTurnId] = useState(null);
  const [enabledCategoriesTruth, setEnabledCategoriesTruth] = useState(['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
  const [enabledCategoriesDare, setEnabledCategoriesDare] = useState(['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
  const [customQuestions, setCustomQuestions] = useState([]);
  const [lastResolution, setLastResolution] = useState(null);
  const [timerDuration, setTimerDuration] = useState(60);
  
  const wsRef = useRef(null);
  const cleanupTimeoutRef = useRef(null);

  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  // Synchronize isHost state whenever users list changes
  useEffect(() => {
    const me = users.find((u) => u.isYou);
    if (me) {
      setIsHost(!!me.isHost);
    }
  }, [users]);

  // Clean up socket on unmount (with a slight delay to allow React 18 StrictMode double-mount reuse)
  useEffect(() => {
    return () => {
      cleanupTimeoutRef.current = setTimeout(() => {
        if (wsRef.current) {
          console.log('Closing websocket connection on component unmount');
          wsRef.current.close();
          wsRef.current = null;
        }
      }, 100);
    };
  }, []);

  const connectWebSocket = (onOpenCallback) => {
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        if (onOpenCallback) onOpenCallback();
        return;
      }
      if (wsRef.current.readyState === WebSocket.CONNECTING) {
        if (onOpenCallback) {
          wsRef.current.addEventListener('open', onOpenCallback, { once: true });
        }
        return;
      }
    }

    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    if (onOpenCallback) {
      ws.addEventListener('open', onOpenCallback, { once: true });
    }

    ws.onopen = () => {
      console.log('Connected to gameplay WebSocket server');
      setIsConnected(true);
      setError(null);
    };

    ws.onclose = () => {
      console.log('Disconnected from gameplay WebSocket server');
      setIsConnected(false);
    };

    ws.onerror = (err) => {
      console.error('WebSocket connection error:', err);
      setError('Connection to game server lost or failed.');
    };

    ws.onmessage = (message) => {
      try {
        const packet = JSON.parse(message.data);
        const { event, data } = packet;

        console.log(`Received websocket event [${event}]:`, data);

        switch (event) {
          case 'room_joined':
            setRoomCode(data.roomCode);
            setUsername(data.username);
            setAvatar(data.avatar || '🐼');
            setUsers(data.users.map((u) => ({
              ...u,
              isYou: u.username === data.username
            })));
            setIsHost(data.isHost);
            setCurrentTurnId(data.currentTurnId);
            setLogs(data.logs || []);
            setCurrentQuestion(data.currentQuestion || null);
            setQuestionDrawnAt(data.questionDrawnAt || null);
            setCurrentQuestionPlayerId(data.currentQuestionPlayerId || null);
            setEnabledCategoriesTruth(data.enabledCategoriesTruth || ['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
            setEnabledCategoriesDare(data.enabledCategoriesDare || ['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
            setCustomQuestions(data.customQuestions || []);
            setTimerDuration(data.timerDuration || 60);
            setError(null);
            sessionStorage.setItem('game_room_code', data.roomCode);
            sessionStorage.setItem('game_username', data.username);
            sessionStorage.setItem('game_avatar', data.avatar || '🐼');

            // Apply default sound preference automatically when entering room
            const savedDefaultSoundOn = localStorage.getItem('default_sound_on');
            if (savedDefaultSoundOn !== null) {
              setMuteStatus(savedDefaultSoundOn === 'false');
            }
            break;

          case 'user_joined':
            // Update the user list, but make sure "isYou" is calculated relative to our client
            setUsers(data.users.map((u) => ({
              ...u,
              isYou: u.username === usernameRef.current
            })));
            setCurrentTurnId(data.currentTurnId);
            setLogs(data.logs || []);
            setCurrentQuestion(data.currentQuestion || null);
            setQuestionDrawnAt(data.questionDrawnAt || null);
            setCurrentQuestionPlayerId(data.currentQuestionPlayerId || null);
            setEnabledCategoriesTruth(data.enabledCategoriesTruth || ['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
            setEnabledCategoriesDare(data.enabledCategoriesDare || ['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
            setCustomQuestions(data.customQuestions || []);
            setTimerDuration(data.timerDuration || 60);
            break;

          case 'user_left':
            if (data.users) {
              setUsers(data.users.map((u) => ({
                ...u,
                isYou: u.username === usernameRef.current
              })));
            } else {
              setUsers((prev) => prev.filter((u) => u.socketId !== data.socketId));
            }
            setCurrentTurnId(data.currentTurnId);
            break;

          case 'spinning':
            setIsSpinning(true);
            setSpinTargetType(data.type || null);
            setCurrentQuestion(null);
            setQuestionDrawnAt(null);
            setCurrentQuestionPlayerId(null);
            setError(null); // clear any previous errors when a new spin begins
            break;

          case 'receive_question':
            setCurrentQuestion(data.question);
            setQuestionDrawnAt(data.questionDrawnAt || null);
            setCurrentQuestionPlayerId(data.currentQuestionPlayerId || null);
            setIsSpinning(false);
            setSpinTargetType(null);
            setCurrentTurnId(data.currentTurnId);
            setLogs(data.logs || []);
            setError(null); // clear any previous errors when question is received
            break;

          case 'room_config_updated':
            setEnabledCategoriesTruth(data.enabledCategoriesTruth || []);
            setEnabledCategoriesDare(data.enabledCategoriesDare || []);
            setCustomQuestions(data.customQuestions || []);
            setTimerDuration(data.timerDuration || 60);
            if (data.users) {
              setUsers(data.users.map((u) => ({
                ...u,
                isYou: u.username === usernameRef.current
              })));
            }
            break;

          case 'error':
            setError(data.message);
            setIsSpinning(false);
            setSpinTargetType(null);
            setQuestionDrawnAt(null);
            break;

          case 'receive_message':
            setMessages((prev) => [...prev, data]);
            break;

          case 'turn_resolved':
            setUsers(data.users.map((u) => ({
              ...u,
              isYou: u.username === usernameRef.current
            })));
            setCurrentQuestion(null);
            setQuestionDrawnAt(null);
            setCurrentQuestionPlayerId(null);
            setCurrentTurnId(data.currentTurnId || null); // sync turn after resolution
            setLogs(data.logs || []);
            setLastResolution({
              resolvedPlayerId: data.resolvedPlayerId || null,
              success: data.success,
              timeout: data.timeout || false,
              timestamp: Date.now(),
            });
            if (data.success) {
              playSuccess();
            } else {
              playFailure();
            }
            break;

          case 'scores_reset':
            setUsers(data.users.map((u) => ({
              ...u,
              isYou: u.username === usernameRef.current
            })));
            setCurrentQuestion(null);
            setQuestionDrawnAt(null);
            setCurrentQuestionPlayerId(null);
            setCurrentTurnId(data.currentTurnId || null);
            setLogs(data.logs || []);
            setLastResolution(null);
            break;

          case 'receive_reaction': {
            const newReaction = {
              id: data.id || Math.random().toString(),
              sender: data.sender,
              emoji: data.emoji,
              x: Math.floor(Math.random() * 80) + 10,
            };
            setActiveReactions((prev) => [...prev, newReaction]);
            // Delay removal slightly longer than animation duration (3s)
            // so the emoji isn't unmounted before fade-out completes
            setTimeout(() => {
              setActiveReactions((prev) => prev.filter((r) => r.id !== newReaction.id));
            }, 3200);
            break;
          }

          default:
            console.warn(`Unhandled WebSocket event: ${event}`);
        }
      } catch (err) {
        console.error('Error parsing incoming WebSocket packet:', err);
      }
    };
  };

  const joinRoom = (code, name, userAvatar = '🐼') => {
    if (cleanupTimeoutRef.current) {
      clearTimeout(cleanupTimeoutRef.current);
      cleanupTimeoutRef.current = null;
    }
    setError(null);
    connectWebSocket(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            event: 'join_room',
            data: {
              roomCode: code.toUpperCase(),
              username: name,
              avatar: userAvatar,
              userId: user?.id || '',
            },
          })
        );
      }
    });
  };

  // Auto-rejoin on mount if roomCode and username are persisted in sessionStorage
  useEffect(() => {
    if (cleanupTimeoutRef.current) {
      clearTimeout(cleanupTimeoutRef.current);
      cleanupTimeoutRef.current = null;
    }

    const savedRoomCode = sessionStorage.getItem('game_room_code');
    const savedUsername = sessionStorage.getItem('game_username');
    const savedAvatar = sessionStorage.getItem('game_avatar') || '🐼';
    if (savedRoomCode && savedUsername) {
      console.log(`Auto-rejoining room ${savedRoomCode} as ${savedUsername} with avatar ${savedAvatar}`);
      joinRoom(savedRoomCode, savedUsername, savedAvatar);
    }
  }, []);

  const createRoom = async () => {
    try {
      const code = await apiCreateRoom();
      return code;
    } catch (err) {
      console.error('Failed to create room via API:', err);
      // Fallback: Generate room code client-side
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    }
  };

  const requestSpin = (type = '') => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'request_spin',
          data: {
            roomCode,
            type,
          },
        })
      );
    } else {
      setError('Cannot request spin: not connected to server.');
    }
  };

  const leaveRoom = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'leave_room',
          data: { roomCode },
        })
      );
      wsRef.current.close();
    }
    // Reset local state
    setRoomCode(null);
    setUsers([]);
    setCurrentQuestion(null);
    setQuestionDrawnAt(null);
    setCurrentQuestionPlayerId(null);
    setIsSpinning(false);
    setIsHost(false);
    setLogs([]);
    setMessages([]);
    setActiveReactions([]);
    setAvatar('🐼');
    setEnabledCategoriesTruth(['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
    setEnabledCategoriesDare(['Friendly', 'Party', 'Deep/Intimate', 'Custom']);
    setCustomQuestions([]);
    sessionStorage.removeItem('game_room_code');
    sessionStorage.removeItem('game_username');
    sessionStorage.removeItem('game_avatar');
  };

  const sendMessage = (content) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'send_message',
          data: { roomCode, content },
        })
      );
    }
  };

  const sendReaction = (emoji) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'send_reaction',
          data: { roomCode, emoji },
        })
      );
    }
  };

  const resolveTurn = (targetPlayerId, success) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'resolve_turn',
          data: { roomCode, targetPlayerId, success },
        })
      );
    }
  };

  const updateRoomConfig = (categoriesTruth, categoriesDare, duration) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'update_room_config',
          data: { 
            roomCode, 
            enabledCategoriesTruth: categoriesTruth,
            enabledCategoriesDare: categoriesDare,
            timerDuration: duration || timerDuration
          },
        })
      );
    }
  };

  const addCustomQuestion = (type, content) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
      wsRef.current.send(
        JSON.stringify({
          event: 'add_custom_question',
          data: { roomCode, type, content },
        })
      );
    }
  };

  const value = {
    roomCode,
    username,
    users,
    isHost,
    currentQuestion,
    questionDrawnAt,
    currentQuestionPlayerId,
    isSpinning,
    spinTargetType,
    logs,
    messages,
    activeReactions,
    error,
    isConnected,
    currentTurnId,
    avatar,
    enabledCategoriesTruth,
    enabledCategoriesDare,
    customQuestions,
    lastResolution,
    timerDuration,
    joinRoom,
    createRoom,
    requestSpin,
    leaveRoom,
    sendMessage,
    sendReaction,
    resolveTurn,
    updateRoomConfig,
    addCustomQuestion,
    resetScores: () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && roomCode) {
        wsRef.current.send(
          JSON.stringify({
            event: 'reset_scores',
            data: { roomCode },
          })
        );
      }
    },
    setError,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};
