package controllers

import (
	"encoding/json"
	"log"

	"github.com/gofiber/contrib/websocket"
	"github.com/google/uuid"
)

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
			sendErrorMessage(client, "Invalid packet format")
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
			sendErrorMessage(client, "Invalid join_room payload")
			return
		}
		handleJoinRoom(client, payload)

	case "request_spin":
		var payload RequestSpinPayload
		if err := json.Unmarshal(data, &payload); err != nil {
			sendErrorMessage(client, "Invalid request_spin payload")
			return
		}
		handleRequestSpin(client, payload)

	case "send_message":
		handleSendMessage(client, data)

	case "send_reaction":
		handleSendReaction(client, data)

	case "resolve_turn":
		handleResolveTurn(client, data)

	case "update_room_config":
		handleUpdateRoomConfig(client, data)

	case "add_custom_question":
		handleAddCustomQuestion(client, data)

	case "leave_room":
		cleanupPlayer(client)

	case "reset_scores":
		handleResetScores(client, data)
	}
}
