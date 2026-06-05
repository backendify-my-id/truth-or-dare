import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { createRoom as apiCreateRoom } from '../services/api';

const GameContext = createContext();

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }
  return context;
};

export const GameProvider = ({ children }) => {
  const [roomCode, setRoomCode] = useState(() => sessionStorage.getItem('game_room_code'));
  const [username, setUsername] = useState(() => sessionStorage.getItem('game_username') || '');
  const usernameRef = useRef('');
  const [users, setUsers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentTurnId, setCurrentTurnId] = useState(null);
  
  const wsRef = useRef(null);

  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  // Clean up socket on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const connectWebSocket = (onOpenCallback) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      if (onOpenCallback) onOpenCallback();
      return;
    }

    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('Connected to gameplay WebSocket server');
      setIsConnected(true);
      setError(null);
      if (onOpenCallback) onOpenCallback();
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
            setUsers(data.users.map((u) => ({
              ...u,
              isYou: u.username === data.username
            })));
            setIsHost(data.isHost);
            setCurrentTurnId(data.currentTurnId);
            setError(null);
            sessionStorage.setItem('game_room_code', data.roomCode);
            sessionStorage.setItem('game_username', data.username);
            break;

          case 'user_joined':
            // Update the user list, but make sure "isYou" is calculated relative to our client
            setUsers(data.users.map((u) => ({
              ...u,
              isYou: u.username === usernameRef.current
            })));
            setCurrentTurnId(data.currentTurnId);
            break;

          case 'user_left':
            setUsers((prev) => prev.filter((u) => u.socketId !== data.socketId));
            setCurrentTurnId(data.currentTurnId);
            break;

          case 'spinning':
            setIsSpinning(true);
            setCurrentQuestion(null);
            break;

          case 'receive_question':
            setCurrentQuestion(data.question);
            setIsSpinning(false);
            setCurrentTurnId(data.currentTurnId);
            break;

          case 'error':
            setError(data.message);
            setIsSpinning(false);
            break;

          default:
            console.warn(`Unhandled WebSocket event: ${event}`);
        }
      } catch (err) {
        console.error('Error parsing incoming WebSocket packet:', err);
      }
    };
  };

  const joinRoom = (code, name) => {
    setError(null);
    connectWebSocket(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            event: 'join_room',
            data: {
              roomCode: code.toUpperCase(),
              username: name,
            },
          })
        );
      }
    });
  };

  // Auto-rejoin on mount if roomCode and username are persisted in sessionStorage
  useEffect(() => {
    const savedRoomCode = sessionStorage.getItem('game_room_code');
    const savedUsername = sessionStorage.getItem('game_username');
    if (savedRoomCode && savedUsername) {
      console.log(`Auto-rejoining room ${savedRoomCode} as ${savedUsername}`);
      joinRoom(savedRoomCode, savedUsername);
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
    setIsSpinning(false);
    setIsHost(false);
    sessionStorage.removeItem('game_room_code');
    sessionStorage.removeItem('game_username');
  };

  const value = {
    roomCode,
    username,
    users,
    isHost,
    currentQuestion,
    isSpinning,
    error,
    isConnected,
    currentTurnId,
    joinRoom,
    createRoom,
    requestSpin,
    leaveRoom,
    setError,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};
