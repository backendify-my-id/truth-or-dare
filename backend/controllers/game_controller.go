package controllers

import (
	"encoding/json"
	"log"
	"sync"
	"time"

	"backend/config"
	"backend/models"

	"github.com/gofiber/contrib/websocket"
	"github.com/google/uuid"
)

// Client represents a connected player
type Client struct {
	ID       string          `json:"socketId"`
	Username string          `json:"username"`
	Conn     *websocket.Conn `json:"-"`
	RoomCode string          `json:"-"`
}

// Room represents a game room session
type Room struct {
	Code          string             `json:"roomCode"`
	HostID        string             `json:"hostId"`
	Clients       map[string]*Client `json:"-"`
	CreatedAt     time.Time          `json:"createdAt"`
	CurrentTurnID string             `json:"currentTurnId"`
}

// Global state for game rooms
var (
	RoomsMutex sync.RWMutex
	Rooms      = make(map[string]*Room)
)

// WSMessage format
type WSMessage struct {
	Event string          `json:"event"`
	Data  json.RawMessage `json:"data"`
}

// OutgoingWSMessage format
type OutgoingWSMessage struct {
	Event string      `json:"event"`
	Data  interface{} `json:"data"`
}

// JoinRoomPayload definition
type JoinRoomPayload struct {
	RoomCode string `json:"roomCode"`
	Username string `json:"username"`
}

// RequestSpinPayload definition
type RequestSpinPayload struct {
	RoomCode string `json:"roomCode"`
	Type     string `json:"type"` // "TRUTH", "DARE" or empty/random
}

// Broadcast sends a message to all clients in a room
func Broadcast(roomCode string, event string, data interface{}, skipClientID string) {
	RoomsMutex.RLock()
	room, exists := Rooms[roomCode]
	if !exists {
		RoomsMutex.RUnlock()
		return
	}

	msg := OutgoingWSMessage{
		Event: event,
		Data:  data,
	}

	payload, err := json.Marshal(msg)
	if err != nil {
		log.Printf("Failed to marshal message for broadcast: %v", err)
		RoomsMutex.RUnlock()
		return
	}

	for id, client := range room.Clients {
		if id == skipClientID {
			continue
		}
		// Write to websocket connection
		go func(c *Client) {
			defer func() {
				if r := recover(); r != nil {
					log.Printf("Recovered from panic in client write: %v", r)
				}
			}()
			c.Conn.WriteMessage(websocket.TextMessage, payload)
		}(client)
	}
	RoomsMutex.RUnlock()
}

// GameWebSocketHandler handles real-time gameplay via WebSocket
func GameWebSocketHandler(c *websocket.Conn) {
	clientID := uuid.New().String()
	client := &Client{
		ID:   clientID,
		Conn: c,
	}

	log.Printf("New WebSocket player connected: %s", clientID)

	defer func() {
		cleanupPlayer(client)
		c.Close()
		log.Printf("Player disconnected: %s", clientID)
	}()

	for {
		messageType, message, err := c.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("WebSocket error: %v", err)
			}
			break
		}

		if messageType != websocket.TextMessage {
			continue
		}

		var wsMsg WSMessage
		if err := json.Unmarshal(message, &wsMsg); err != nil {
			log.Printf("Error unmarshaling message: %v", err)
			sendErrorMessage(c, "Invalid packet format")
			continue
		}

		handleEvent(client, wsMsg.Event, wsMsg.Data)
	}
}

func handleEvent(client *Client, event string, data json.RawMessage) {
	switch event {
	case "join_room":
		var payload JoinRoomPayload
		if err := json.Unmarshal(data, &payload); err != nil {
			sendErrorMessage(client.Conn, "Invalid join_room payload")
			return
		}
		handleJoinRoom(client, payload)

	case "request_spin":
		var payload RequestSpinPayload
		if err := json.Unmarshal(data, &payload); err != nil {
			sendErrorMessage(client.Conn, "Invalid request_spin payload")
			return
		}
		handleRequestSpin(client, payload)

	case "leave_room":
		cleanupPlayer(client)
	}
}

func handleJoinRoom(client *Client, payload JoinRoomPayload) {
	roomCode := payload.RoomCode
	if len(roomCode) < 4 {
		sendErrorMessage(client.Conn, "Invalid room code")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[roomCode]
	if !exists {
		// Create room if it doesn't exist
		room = &Room{
			Code:          roomCode,
			HostID:        client.ID,
			CurrentTurnID: client.ID, // Host starts first turn
			Clients:       make(map[string]*Client),
			CreatedAt:     time.Now(),
		}
		Rooms[roomCode] = room
	}

	// If current turn is empty, set it
	if room.CurrentTurnID == "" {
		room.CurrentTurnID = client.ID
	}

	// Update client room metadata
	client.RoomCode = roomCode
	client.Username = payload.Username
	if client.Username == "" {
		client.Username = "Guest_" + client.ID[:6]
	}

	// Add client to room
	room.Clients[client.ID] = client
	RoomsMutex.Unlock()

	// Get player list to send back
	RoomsMutex.RLock()
	var usersList []map[string]interface{}
	for id, cl := range room.Clients {
		usersList = append(usersList, map[string]interface{}{
			"socketId": id,
			"username": cl.Username,
			"isYou":    id == client.ID,
		})
	}
	isHost := room.HostID == client.ID
	RoomsMutex.RUnlock()

	// 1. Notify the joining user
	sendWSMessage(client.Conn, "room_joined", map[string]interface{}{
		"roomCode":      roomCode,
		"username":      client.Username,
		"users":         usersList,
		"isHost":        isHost,
		"currentTurnId": room.CurrentTurnID,
	})

	// 2. Broadcast to other users in the room
	Broadcast(roomCode, "user_joined", map[string]interface{}{
		"socketId":      client.ID,
		"username":      client.Username,
		"users":         usersList,
		"currentTurnId": room.CurrentTurnID,
	}, client.ID)

	log.Printf("User %s (%s) joined room %s", client.Username, client.ID, roomCode)
}

// selectNextTurn advances the active turn to the next client in the room
func selectNextTurn(room *Room) {
	if len(room.Clients) <= 1 {
		return
	}

	// Collect client IDs
	var ids []string
	for id := range room.Clients {
		ids = append(ids, id)
	}

	// Find index of current turn ID
	currentIndex := -1
	for i, id := range ids {
		if id == room.CurrentTurnID {
			currentIndex = i
			break
		}
	}

	// Cycle to next client
	if currentIndex == -1 || currentIndex == len(ids)-1 {
		room.CurrentTurnID = ids[0]
	} else {
		room.CurrentTurnID = ids[currentIndex+1]
	}
}

func handleRequestSpin(client *Client, payload RequestSpinPayload) {
	roomCode := payload.RoomCode
	if client.RoomCode != roomCode {
		sendErrorMessage(client.Conn, "Not authorized for this room")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[roomCode]
	if !exists {
		RoomsMutex.Unlock()
		sendErrorMessage(client.Conn, "Room not found")
		return
	}

	// Enforce turn-based control
	if room.CurrentTurnID != "" && room.CurrentTurnID != client.ID {
		RoomsMutex.Unlock()
		sendErrorMessage(client.Conn, "It is not your turn to spin!")
		return
	}

	spinType := payload.Type

	// Fetch random question from DB
	var question models.Question
	var err error

	query := config.DB
	if spinType == "TRUTH" || spinType == "DARE" {
		query = query.Where("type = ?", spinType)
	}

	// Order by random in postgres
	err = query.Order("RANDOM()").First(&question).Error
	if err != nil {
		RoomsMutex.Unlock()
		log.Printf("Error fetching random question: %v", err)
		sendErrorMessage(client.Conn, "No questions available in database")
		return
	}

	// Update turn to next player
	selectNextTurn(room)
	nextTurnID := room.CurrentTurnID
	RoomsMutex.Unlock()

	// Send spinning event to all room members
	Broadcast(roomCode, "spinning", map[string]interface{}{
		"roomCode": roomCode,
	}, "")

	// Simulate delay for spin animation
	go func() {
		time.Sleep(1 * time.Second)
		Broadcast(roomCode, "receive_question", map[string]interface{}{
			"question": map[string]interface{}{
				"id":       question.ID,
				"type":     question.Type,
				"content":  question.Content,
				"category": question.Category,
			},
			"requestedBy": map[string]interface{}{
				"socketId": client.ID,
				"username": client.Username,
			},
			"currentTurnId": nextTurnID,
		}, "")
	}()
}

func cleanupPlayer(client *Client) {
	if client.RoomCode == "" {
		return
	}

	roomCode := client.RoomCode
	RoomsMutex.Lock()
	room, exists := Rooms[roomCode]
	if !exists {
		RoomsMutex.Unlock()
		return
	}

	delete(room.Clients, client.ID)

	// If the host left, assign a new host if possible
	if room.HostID == client.ID && len(room.Clients) > 0 {
		for newHostID := range room.Clients {
			room.HostID = newHostID
			break
		}
	}

	// If the current turn player left, update active turn to someone else
	if room.CurrentTurnID == client.ID {
		if len(room.Clients) > 0 {
			for newTurnID := range room.Clients {
				room.CurrentTurnID = newTurnID
				break
			}
		} else {
			room.CurrentTurnID = ""
		}
	}

	// Clean up room if empty
	empty := len(room.Clients) == 0
	if empty {
		delete(Rooms, roomCode)
		log.Printf("Room %s deleted (empty)", roomCode)
	}
	RoomsMutex.Unlock()

	client.RoomCode = ""

	if !empty {
		// Notify remaining clients
		Broadcast(roomCode, "user_left", map[string]interface{}{
			"socketId":      client.ID,
			"username":      client.Username,
			"currentTurnId": room.CurrentTurnID,
		}, "")
	}
}

func sendWSMessage(c *websocket.Conn, event string, data interface{}) {
	msg := OutgoingWSMessage{
		Event: event,
		Data:  data,
	}
	payload, err := json.Marshal(msg)
	if err != nil {
		log.Printf("Failed to marshal message: %v", err)
		return
	}
	c.WriteMessage(websocket.TextMessage, payload)
}

func sendErrorMessage(c *websocket.Conn, message string) {
	sendWSMessage(c, "error", map[string]interface{}{
		"message": message,
	})
}
