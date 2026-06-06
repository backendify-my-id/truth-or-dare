package controllers

import (
	"encoding/json"
	"fmt"
	"log"
	"sort"
	"time"

	"backend/config"
	"backend/models"

	"github.com/gofiber/contrib/websocket"
)

// SafeWriteMessage wraps Conn.WriteMessage with a mutex lock to prevent concurrent write panic/race conditions
func (c *Client) SafeWriteMessage(messageType int, data []byte) error {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.Conn == nil {
		return fmt.Errorf("connection is nil")
	}
	return c.Conn.WriteMessage(messageType, data)
}

// randIntn returns a random int in [0, n) using the seeded rng, safe for concurrent use.
func randIntn(n int) int {
	rngMu.Lock()
	defer rngMu.Unlock()
	return rng.Intn(n)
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
			if err := c.SafeWriteMessage(websocket.TextMessage, payload); err != nil {
				log.Printf("Failed to write event '%s' to client %s (%s): %v", event, c.Username, c.ID, err)
			}
		}(client)
	}
	RoomsMutex.RUnlock()
}

// selectNextTurn advances the active turn to the next client in the room.
// IDs are sorted to ensure consistent, deterministic round-robin order.
func selectNextTurn(room *Room) {
	if len(room.Clients) <= 1 {
		return
	}

	// Collect and sort client IDs for deterministic order
	var ids []string
	for id := range room.Clients {
		ids = append(ids, id)
	}
	sort.Strings(ids)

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

func drawQuestion(room *Room, qType string) (models.Question, error) {
	// Filter categories depending on qType (TRUTH or DARE)
	var enabledCats []string
	if qType == "TRUTH" {
		enabledCats = room.EnabledCategoriesTruth
	} else {
		enabledCats = room.EnabledCategoriesDare
	}

	// Filter room's custom questions matching the type
	var matchingCustom []models.Question
	customEnabled := false
	for _, cat := range enabledCats {
		if cat == "Custom" {
			customEnabled = true
			break
		}
	}

	if customEnabled {
		for _, q := range room.CustomQuestions {
			if string(q.Type) == qType {
				matchingCustom = append(matchingCustom, q)
			}
		}
	}

	// If custom is enabled, matching custom questions exist, and random roll says so (40% chance)
	if len(matchingCustom) > 0 && randIntn(10) < 4 {
		return matchingCustom[randIntn(len(matchingCustom))], nil
	}

	// Otherwise, fetch from database based on enabled categories
	var dbCategories []string
	for _, cat := range enabledCats {
		switch cat {
		case "Friendly":
			dbCategories = append(dbCategories, "Soft")
		case "Party":
			dbCategories = append(dbCategories, "Funny")
		case "Deep/Intimate":
			dbCategories = append(dbCategories, "Deep", "Hot")
		}
	}

	// If dbCategories is empty, default to all of them so we don't return error
	if len(dbCategories) == 0 {
		dbCategories = []string{"Soft", "Funny", "Deep", "Hot"}
	}

	var question models.Question
	query := config.DB.Where("type = ? AND category IN ?", qType, dbCategories)
	err := query.Order("RANDOM()").First(&question).Error
	if err != nil {
		// Fallback: draw any question of qType if categories are too restrictive
		err = config.DB.Where("type = ?", qType).Order("RANDOM()").First(&question).Error
		if err != nil {
			return models.Question{}, err
		}
	}

	return question, nil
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

	// If the leaving player is the active question player, resolve their turn as a failure
	activeQuestionCleared := false
	if room.CurrentQuestionPlayerID == client.ID {
		room.CurrentQuestion = nil
		room.QuestionDrawnAt = time.Time{}
		room.CurrentQuestionPlayerID = ""
		room.CurrentQuestionPoints = 0
		room.CurrentQuestionEffect = ""
		activeQuestionCleared = true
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
		RoomsMutex.RLock()
		// Build updated user list
		var usersList []map[string]interface{}
		for id, cl := range room.Clients {
			usersList = append(usersList, map[string]interface{}{
				"socketId": id,
				"username": cl.Username,
				"isYou":    false,
				"points":   cl.Points,
				"avatar":   cl.Avatar,
				"isHost":   id == room.HostID,
			})
		}
		roomLogs := room.Logs
		RoomsMutex.RUnlock()

		if activeQuestionCleared {
			// Broadcast turn_resolved so all clients know the card is cleared
			Broadcast(roomCode, "turn_resolved", map[string]interface{}{
				"users":                   usersList,
				"currentTurnId":           room.CurrentTurnID,
				"logs":                    roomLogs,
				"currentQuestionPlayerId": "",
				"success":                 false,
				"resolvedPlayerId":        client.ID,
			}, "")
		}

		// Notify remaining clients
		Broadcast(roomCode, "user_left", map[string]interface{}{
			"socketId":      client.ID,
			"username":      client.Username,
			"currentTurnId": room.CurrentTurnID,
			"users":         usersList,
		}, "")
	}
}

func sendWSMessage(client *Client, event string, data interface{}) {
	msg := OutgoingWSMessage{
		Event: event,
		Data:  data,
	}
	payload, err := json.Marshal(msg)
	if err != nil {
		log.Printf("Failed to marshal message: %v", err)
		return
	}
	client.SafeWriteMessage(websocket.TextMessage, payload)
}

func sendErrorMessage(client *Client, message string) {
	sendWSMessage(client, "error", map[string]interface{}{
		"message": message,
	})
}
