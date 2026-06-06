package controllers

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math/rand"
	"strings"
	"time"

	"backend/config"
	"backend/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

func handleSendMessage(client *Client, data json.RawMessage) {
	var payload SendMessagePayload
	if err := json.Unmarshal(data, &payload); err != nil {
		sendErrorMessage(client, "Invalid send_message payload")
		return
	}

	if client.RoomCode == "" || client.RoomCode != payload.RoomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	content := strings.TrimSpace(payload.Content)
	if content == "" || len(content) > 200 {
		sendErrorMessage(client, "Message content must be between 1 and 200 characters")
		return
	}

	Broadcast(payload.RoomCode, "receive_message", map[string]interface{}{
		"id":        uuid.New().String(),
		"sender":    client.Username,
		"content":   content,
		"timestamp": time.Now(),
	}, "")

	if client.UserID != "" {
		go incrementActivityCountAndCheckAchievement(client.UserID, client.Username, payload.RoomCode, "chat")
	}
}

func handleSendReaction(client *Client, data json.RawMessage) {
	var payload SendReactionPayload
	if err := json.Unmarshal(data, &payload); err != nil {
		sendErrorMessage(client, "Invalid send_reaction payload")
		return
	}

	if client.RoomCode == "" || client.RoomCode != payload.RoomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	emoji := strings.TrimSpace(payload.Emoji)
	if emoji == "" || len(emoji) > 12 {
		sendErrorMessage(client, "Invalid emoji")
		return
	}

	Broadcast(payload.RoomCode, "receive_reaction", map[string]interface{}{
		"id":     uuid.New().String(),
		"sender": client.Username,
		"emoji":  emoji,
	}, "")

	if client.UserID != "" {
		go incrementActivityCountAndCheckAchievement(client.UserID, client.Username, payload.RoomCode, "reaction")
	}
}

func handleResolveTurn(client *Client, data json.RawMessage) {
	var payload ResolveTurnPayload
	if err := json.Unmarshal(data, &payload); err != nil {
		sendErrorMessage(client, "Invalid resolve_turn payload")
		return
	}

	if client.RoomCode == "" || client.RoomCode != payload.RoomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[payload.RoomCode]
	if !exists {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Room not found")
		return
	}

	// Prevent voting if no active challenge exists
	if room.CurrentQuestion == nil {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "No active challenge to resolve")
		return
	}

	// Ensure the resolve is targeting the active player
	if room.CurrentQuestionPlayerID != payload.TargetPlayerID {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Target player is not the active challenge player")
		return
	}

	// Prevent self-voting/self-resolving
	if client.ID == payload.TargetPlayerID {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "You cannot verify or resolve your own turn!")
		return
	}

	// Target player gets points
	targetClient, targetExists := room.Clients[payload.TargetPlayerID]
	if !targetExists {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Target player not found in this room")
		return
	}

	if payload.Success {
		pointsToAward := room.CurrentQuestionPoints
		if pointsToAward <= 0 {
			pointsToAward = 10
		}
		targetClient.Points += pointsToAward

		if room.CurrentQuestionEffect == "STEAL_POINTS" {
			// Find an opponent with points to steal from
			var opponents []*Client
			for id, cl := range room.Clients {
				if id != payload.TargetPlayerID && cl.Points > 0 {
					opponents = append(opponents, cl)
				}
			}
			if len(opponents) > 0 {
				// Pick a victim to steal from
				victim := opponents[rand.Intn(len(opponents))]
				
				stealAmount := 5
				if victim.Points < 5 {
					stealAmount = victim.Points
				}
				victim.Points -= stealAmount
				targetClient.Points += stealAmount

				// Append log
				room.Logs = append(room.Logs, GameLog{
					ID:        uuid.New().String(),
					Player:    "System",
					Type:      "STEAL",
					Content:   fmt.Sprintf("🎯 %s mencuri %d poin dari %s!", targetClient.Username, stealAmount, victim.Username),
					Timestamp: time.Now(),
				})
			}
		}
	}

	// Update player stats and achievements in DB
	if room.CurrentQuestion != nil {
		pointsToAward := room.CurrentQuestionPoints
		if pointsToAward <= 0 {
			pointsToAward = 10
		}
		if room.CurrentQuestionEffect == "DOUBLE_POINTS" {
			pointsToAward *= 2
		}
		isSteal := room.CurrentQuestionEffect == "STEAL_POINTS" && payload.Success
		updateStatsAndAchievements(room, targetClient, string(room.CurrentQuestion.Type), payload.Success, pointsToAward, isSteal)
	}

	// Clear current question since it's resolved
	room.CurrentQuestion = nil
	room.QuestionDrawnAt = time.Time{}
	room.CurrentQuestionPlayerID = ""
	room.CurrentQuestionPoints = 0
	room.CurrentQuestionEffect = ""

	// Build updated user list
	var usersList []map[string]interface{}
	for id, cl := range room.Clients {
		usersList = append(usersList, map[string]interface{}{
			"socketId":     id,
			"username":     cl.Username,
			"isYou":        false, // Resolved client-side
			"points":       cl.Points,
			"avatar":       cl.Avatar,
			"isHost":       id == room.HostID,
			"activeFrame":  cl.ActiveFrame,
			"presetAvatar": cl.PresetAvatar,
			"isPrivate":    cl.IsPrivate,
			"userId":       cl.UserID,
		})
	}
	roomLogs := room.Logs
	RoomsMutex.Unlock()

	// Broadcast turn resolved to all clients
	Broadcast(payload.RoomCode, "turn_resolved", map[string]interface{}{
		"users":                   usersList,
		"currentTurnId":           room.CurrentTurnID,
		"logs":                    roomLogs,
		"currentQuestionPlayerId": "",
		"success":                 payload.Success,
		"resolvedPlayerId":        payload.TargetPlayerID,
	}, "")
}

func handleUpdateRoomConfig(client *Client, data json.RawMessage) {
	var payload struct {
		RoomCode               string   `json:"roomCode"`
		EnabledCategoriesTruth []string `json:"enabledCategoriesTruth"`
		EnabledCategoriesDare  []string `json:"enabledCategoriesDare"`
		TimerDuration          int      `json:"timerDuration"`
	}
	if err := json.Unmarshal(data, &payload); err != nil {
		sendErrorMessage(client, "Invalid update_room_config payload")
		return
	}

	if client.RoomCode == "" || client.RoomCode != payload.RoomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[payload.RoomCode]
	if !exists {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Room not found")
		return
	}

	// Host-only authorization check
	if room.HostID != client.ID {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Only the host can modify room configurations")
		return
	}

	room.EnabledCategoriesTruth = payload.EnabledCategoriesTruth
	room.EnabledCategoriesDare = payload.EnabledCategoriesDare
	if payload.TimerDuration >= 15 && payload.TimerDuration <= 180 {
		room.TimerDuration = payload.TimerDuration
	}

	// Build updated user list
	var usersList []map[string]interface{}
	for id, cl := range room.Clients {
		usersList = append(usersList, map[string]interface{}{
			"socketId":     id,
			"username":     cl.Username,
			"isYou":        false,
			"points":       cl.Points,
			"avatar":       cl.Avatar,
			"isHost":       id == room.HostID,
			"activeFrame":  cl.ActiveFrame,
			"presetAvatar": cl.PresetAvatar,
			"isPrivate":    cl.IsPrivate,
			"userId":       cl.UserID,
		})
	}
	roomTimerDuration := room.TimerDuration
	roomCategoriesTruth := room.EnabledCategoriesTruth
	roomCategoriesDare := room.EnabledCategoriesDare
	roomCustomQuestions := room.CustomQuestions
	RoomsMutex.Unlock()

	// Broadcast config change
	Broadcast(payload.RoomCode, "room_config_updated", map[string]interface{}{
		"enabledCategoriesTruth": roomCategoriesTruth,
		"enabledCategoriesDare":  roomCategoriesDare,
		"customQuestions":        roomCustomQuestions,
		"timerDuration":          roomTimerDuration,
		"users":                  usersList,
	}, "")
}

func handleAddCustomQuestion(client *Client, data json.RawMessage) {
	var payload struct {
		RoomCode string `json:"roomCode"`
		Type     string `json:"type"` // "TRUTH", "DARE"
		Content  string `json:"content"`
	}
	if err := json.Unmarshal(data, &payload); err != nil {
		sendErrorMessage(client, "Invalid add_custom_question payload")
		return
	}

	// Validate question type — only TRUTH or DARE allowed
	if payload.Type != "TRUTH" && payload.Type != "DARE" {
		sendErrorMessage(client, "Question type must be TRUTH or DARE")
		return
	}

	if client.RoomCode == "" || client.RoomCode != payload.RoomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	content := strings.TrimSpace(payload.Content)
	if content == "" || len(content) > 200 {
		sendErrorMessage(client, "Question content must be between 1 and 200 characters")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[payload.RoomCode]
	if !exists {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Room not found")
		return
	}

	// Host-only authorization check
	if room.HostID != client.ID {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Only the host can add custom questions")
		return
	}

	newQ := models.Question{
		ID:       uint(1000 + len(room.CustomQuestions)),
		Type:     models.QuestionType(payload.Type),
		Content:  content,
		Category: "Custom",
	}
	room.CustomQuestions = append(room.CustomQuestions, newQ)

	// Build updated user list
	var usersList []map[string]interface{}
	for id, cl := range room.Clients {
		usersList = append(usersList, map[string]interface{}{
			"socketId":     id,
			"username":     cl.Username,
			"isYou":        false,
			"points":       cl.Points,
			"avatar":       cl.Avatar,
			"isHost":       id == room.HostID,
			"activeFrame":  cl.ActiveFrame,
			"presetAvatar": cl.PresetAvatar,
			"isPrivate":    cl.IsPrivate,
			"userId":       cl.UserID,
		})
	}
	RoomsMutex.Unlock()

	// Broadcast config change
	Broadcast(payload.RoomCode, "room_config_updated", map[string]interface{}{
		"enabledCategoriesTruth": room.EnabledCategoriesTruth,
		"enabledCategoriesDare":  room.EnabledCategoriesDare,
		"customQuestions":        room.CustomQuestions,
		"users":                  usersList,
	}, "")
}

func handleJoinRoom(client *Client, payload JoinRoomPayload) {
	roomCode := payload.RoomCode
	if len(roomCode) < 4 {
		sendErrorMessage(client, "Invalid room code")
		return
	}

	isNewRoomCreated := false
	RoomsMutex.Lock()
	room, exists := Rooms[roomCode]
	if !exists {
		isNewRoomCreated = true
		// Create room if it doesn't exist
		room = &Room{
			Code:                   roomCode,
			HostID:                 client.ID,
			CurrentTurnID:          client.ID, // Host starts first turn
			Clients:                make(map[string]*Client),
			CreatedAt:              time.Now(),
			Logs:                   make([]GameLog, 0),
			CustomQuestions:        make([]models.Question, 0),
			EnabledCategoriesTruth: []string{"Friendly", "Party", "Deep/Intimate", "Custom"},
			EnabledCategoriesDare:  []string{"Friendly", "Party", "Deep/Intimate", "Custom"},
			TimerDuration:          60,
		}
		Rooms[roomCode] = room
	}

	// If current turn is empty, set it
	if room.CurrentTurnID == "" {
		room.CurrentTurnID = client.ID
	}

	// Update client room metadata
	client.RoomCode = roomCode
	client.Username = strings.TrimSpace(payload.Username)
	client.Avatar = strings.TrimSpace(payload.Avatar)
	client.UserID = strings.TrimSpace(payload.UserID)

	// Load DB profile fields if authenticated
	if client.UserID != "" {
		var dbUser models.User
		if err := config.DB.First(&dbUser, "id = ?", client.UserID).Error; err == nil {
			client.ActiveFrame = dbUser.ActiveFrame
			client.PresetAvatar = dbUser.PresetAvatar
			client.IsPrivate = dbUser.IsPrivate
		}
	} else {
		client.ActiveFrame = "default"
		client.PresetAvatar = ""
		client.IsPrivate = false
	}

	// Validate username: 1-20 chars
	if client.Username == "" {
		client.Username = "Guest_" + client.ID[:6]
	} else if len(client.Username) > 20 {
		client.Username = client.Username[:20]
	}

	// Validate avatar: max 8 chars (fits multi-codepoint emoji)
	if client.Avatar == "" {
		client.Avatar = "🐼"
	} else if len(client.Avatar) > 32 {
		client.Avatar = "🐼"
	}

	// Add client to room
	room.Clients[client.ID] = client
	RoomsMutex.Unlock()

	// If a new room was created and host is logged in, increment their HostCount
	if isNewRoomCreated && client.UserID != "" {
		go incrementHostCountAndCheckAchievement(client.UserID, client.Username, room)
	}

	// Get player list to send back
	RoomsMutex.RLock()
	var usersList []map[string]interface{}
	for id, cl := range room.Clients {
		usersList = append(usersList, map[string]interface{}{
			"socketId":     id,
			"username":     cl.Username,
			"isYou":        id == client.ID,
			"points":       cl.Points,
			"avatar":       cl.Avatar,
			"isHost":       id == room.HostID,
			"activeFrame":  cl.ActiveFrame,
			"presetAvatar": cl.PresetAvatar,
			"isPrivate":    cl.IsPrivate,
			"userId":       cl.UserID,
		})
	}
	isHost := room.HostID == client.ID
	roomLogs := room.Logs
	roomQuestion := room.CurrentQuestion
	roomQuestionDrawnAt := room.QuestionDrawnAt
	roomQuestionPlayerID := room.CurrentQuestionPlayerID
	roomCategoriesTruth := room.EnabledCategoriesTruth
	roomCategoriesDare := room.EnabledCategoriesDare
	roomCustomQuestions := room.CustomQuestions
	roomTimerDuration := room.TimerDuration
	RoomsMutex.RUnlock()

	// 1. Notify the joining user
	sendWSMessage(client, "room_joined", map[string]interface{}{
		"roomCode":                roomCode,
		"username":                client.Username,
		"users":                   usersList,
		"isHost":                  isHost,
		"currentTurnId":           room.CurrentTurnID,
		"logs":                    roomLogs,
		"currentQuestion":         roomQuestion,
		"questionDrawnAt":         roomQuestionDrawnAt,
		"currentQuestionPlayerId": roomQuestionPlayerID,
		"enabledCategoriesTruth":  roomCategoriesTruth,
		"enabledCategoriesDare":   roomCategoriesDare,
		"customQuestions":         roomCustomQuestions,
		"timerDuration":          roomTimerDuration,
	})

	// 2. Broadcast to other users in the room
	Broadcast(roomCode, "user_joined", map[string]interface{}{
		"socketId":                client.ID,
		"username":                client.Username,
		"users":                   usersList,
		"currentTurnId":           room.CurrentTurnID,
		"logs":                    roomLogs,
		"currentQuestion":         roomQuestion,
		"questionDrawnAt":         roomQuestionDrawnAt,
		"currentQuestionPlayerId": roomQuestionPlayerID,
		"enabledCategoriesTruth":  roomCategoriesTruth,
		"enabledCategoriesDare":   roomCategoriesDare,
		"customQuestions":         roomCustomQuestions,
		"timerDuration":          roomTimerDuration,
	}, client.ID)

	log.Printf("User %s (%s) joined room %s", client.Username, client.ID, roomCode)
}

func handleRequestSpin(client *Client, payload RequestSpinPayload) {
	roomCode := payload.RoomCode
	if client.RoomCode == "" || client.RoomCode != roomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[roomCode]
	if !exists {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Room not found")
		return
	}

	// Enforce that there must be at least 2 players to start a spin
	if len(room.Clients) < 2 {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Cannot spin the wheel with fewer than 2 players in the room!")
		return
	}

	// Enforce turn-based control
	if room.CurrentTurnID != "" && room.CurrentTurnID != client.ID {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "It is not your turn to spin!")
		return
	}

	// Enforce active question restriction
	if room.CurrentQuestion != nil {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Cannot spin while a challenge is active! Please resolve the active card first.")
		return
	}

	spinType := payload.Type
	chosenSegment := "TRUTH"
	points := 10
	effect := ""
	targetPlayerID := client.ID

	if spinType == "TRUTH" {
		chosenSegment = "TRUTH"
	} else if spinType == "DARE" {
		chosenSegment = "DARE"
	} else {
		// Random Spin: choose from all 8 segments based on wheel distribution
		randNum := randIntn(8)
		switch randNum {
		case 0, 3:
			chosenSegment = "TRUTH"
		case 1, 5:
			chosenSegment = "DARE"
		case 2:
			chosenSegment = "DOUBLE_POINTS"
			points = 20
			effect = "DOUBLE_POINTS"
		case 4:
			chosenSegment = "STEAL_POINTS"
			effect = "STEAL_POINTS"
		case 6:
			chosenSegment = "SKIP_TURN"
			effect = "SKIP_TURN"
			points = 0
		case 7:
			chosenSegment = "SWAP_TURN"
			effect = "SWAP_TURN"
		}
	}

	var question models.Question
	var err error

	if chosenSegment == "SKIP_TURN" {
		question = models.Question{
			ID:       9999,
			Type:     models.QuestionType("SKIP_TURN"),
			Content:  "Skip Turn ⏭️! Kamu aman putaran ini. Tidak ada tantangan dan poin.",
			Category: "Wildcard",
		}
	} else if chosenSegment == "SWAP_TURN" {
		// Select random opponent to answer this question
		var opponents []string
		for id := range room.Clients {
			if id != client.ID {
				opponents = append(opponents, id)
			}
		}
		if len(opponents) > 0 {
			targetPlayerID = opponents[randIntn(len(opponents))]
		}

		qType := "TRUTH"
		if randIntn(2) == 0 {
			qType = "DARE"
		}
		question, err = drawQuestion(room, qType)
		if err != nil {
			question = models.Question{ID: 1, Type: models.QuestionType(qType), Content: "Sebutkan satu kebohongan terbesarmu.", Category: "Soft"}
		}
		targetName := room.Clients[targetPlayerID].Username
		question.Content = fmt.Sprintf("Swap Turn 🔄! %s harus menjawab tantangan ini: %s", targetName, question.Content)
	} else if chosenSegment == "DOUBLE_POINTS" || chosenSegment == "STEAL_POINTS" {
		qType := "TRUTH"
		if randIntn(2) == 0 {
			qType = "DARE"
		}
		question, err = drawQuestion(room, qType)
		if err != nil {
			question = models.Question{ID: 1, Type: models.QuestionType(qType), Content: "Sebutkan satu kebohongan terbesarmu.", Category: "Soft"}
		}
		if chosenSegment == "DOUBLE_POINTS" {
			question.Content = fmt.Sprintf("Double Points 🔥! %s", question.Content)
		} else {
			question.Content = fmt.Sprintf("Steal Points 🎯! %s", question.Content)
		}
	} else {
		// Normal TRUTH or DARE
		question, err = drawQuestion(room, chosenSegment)
		if err != nil {
			RoomsMutex.Unlock()
			log.Printf("Error fetching random question: %v", err)
			sendErrorMessage(client, "No questions available in database")
			return
		}
	}

	// Update turn to next player
	selectNextTurn(room)
	nextTurnID := room.CurrentTurnID

	// Set active question & countdown timer start time (starts after 3s spinning animation)
	room.CurrentQuestion = &question
	room.QuestionDrawnAt = time.Now().Add(3 * time.Second)
	room.CurrentQuestionPlayerID = targetPlayerID
	room.CurrentQuestionPoints = points
	room.CurrentQuestionEffect = effect
	questionDrawnAt := room.QuestionDrawnAt
	questionPlayerID := room.CurrentQuestionPlayerID

	// Create and append log
	newLog := GameLog{
		ID:        uuid.New().String(),
		Player:    client.Username,
		Type:      chosenSegment,
		Content:   question.Content,
		Timestamp: time.Now(),
	}
	room.Logs = append(room.Logs, newLog)
	// Cap logs at 50 entries to prevent unbounded memory growth
	if len(room.Logs) > 50 {
		room.Logs = room.Logs[len(room.Logs)-50:]
	}
	roomLogs := room.Logs // Copy list to broadcast
	roomTimerDuration := room.TimerDuration

	RoomsMutex.Unlock()

	// Send spinning event to all room members
	Broadcast(roomCode, "spinning", map[string]interface{}{
		"roomCode": roomCode,
		"type":     chosenSegment,
	}, "")

	// Simulate delay for spin animation
	go func() {
		time.Sleep(3 * time.Second)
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
			"currentTurnId":           nextTurnID,
			"logs":                    roomLogs,
			"questionDrawnAt":         questionDrawnAt,
			"currentQuestionPlayerId": questionPlayerID,
		}, "")

		// If skip turn, auto-resolve in 5 seconds
		if chosenSegment == "SKIP_TURN" {
			go func() {
				time.Sleep(5 * time.Second)
				RoomsMutex.Lock()

				currentRoom, exists := Rooms[roomCode]
				if exists && currentRoom.CurrentQuestion != nil && currentRoom.CurrentQuestion.ID == question.ID {
					currentRoom.CurrentQuestion = nil
					currentRoom.QuestionDrawnAt = time.Time{}
					currentRoom.CurrentQuestionPlayerID = ""
					currentRoom.CurrentQuestionPoints = 0
					currentRoom.CurrentQuestionEffect = ""

					var usersList []map[string]interface{}
					for id, cl := range currentRoom.Clients {
						usersList = append(usersList, map[string]interface{}{
							"socketId": id,
							"username": cl.Username,
							"isYou":    false,
							"points":   cl.Points,
							"avatar":   cl.Avatar,
							"isHost":   id == currentRoom.HostID,
						})
					}

					currentTurnID := currentRoom.CurrentTurnID
					currentLogs := currentRoom.Logs
					RoomsMutex.Unlock()

					Broadcast(roomCode, "turn_resolved", map[string]interface{}{
						"users":                   usersList,
						"currentTurnId":           currentTurnID,
						"logs":                    currentLogs,
						"currentQuestionPlayerId": "",
						"success":                 true,
						"resolvedPlayerId":        questionPlayerID,
					}, "")
				} else {
					RoomsMutex.Unlock()
				}
			}()
			return
		}

		// Start Auto-Timeout Resolution Timer (roomTimerDuration + 5 seconds buffer)
		go func() {
			time.Sleep(time.Duration(roomTimerDuration+5) * time.Second)
			RoomsMutex.Lock()

			currentRoom, exists := Rooms[roomCode]
			if !exists {
				RoomsMutex.Unlock()
				log.Printf("[Auto-Timeout] Room %s does not exist", roomCode)
				return
			}
			if currentRoom.CurrentQuestion == nil {
				RoomsMutex.Unlock()
				log.Printf("[Auto-Timeout] Room %s has no active question", roomCode)
				return
			}

			log.Printf("[Auto-Timeout] Debug Room %s: currentQ.ID=%d (expected=%d), activePlayer=%s (expected=%s)",
				roomCode, currentRoom.CurrentQuestion.ID, question.ID,
				currentRoom.CurrentQuestionPlayerID, questionPlayerID)

			if currentRoom.CurrentQuestion.ID == question.ID && 
				currentRoom.CurrentQuestionPlayerID == questionPlayerID {
				
				log.Printf("Auto-resolving room %s due to timeout", roomCode)
				
				// Reset state
				currentRoom.CurrentQuestion = nil
				currentRoom.QuestionDrawnAt = time.Time{}
				currentRoom.CurrentQuestionPlayerID = ""
				currentRoom.CurrentQuestionEffect = ""
				currentRoom.CurrentQuestionPoints = 0

				// Build updated user list
				var usersList []map[string]interface{}
				for id, cl := range currentRoom.Clients {
					usersList = append(usersList, map[string]interface{}{
						"socketId": id,
						"username": cl.Username,
						"isYou":    false,
						"points":   cl.Points,
						"avatar":   cl.Avatar,
						"isHost":   id == currentRoom.HostID,
					})
				}
				roomLogs := currentRoom.Logs
				currentTurnID := currentRoom.CurrentTurnID
				RoomsMutex.Unlock()

				// Broadcast timeout resolution to all clients
				Broadcast(roomCode, "turn_resolved", map[string]interface{}{
					"users":                   usersList,
					"currentTurnId":           currentTurnID,
					"logs":                    roomLogs,
					"currentQuestionPlayerId": "",
					"success":                 false, // Fail
					"timeout":                 true,
					"resolvedPlayerId":        questionPlayerID,
				}, "")
			} else {
				RoomsMutex.Unlock()
			}
		}()
	}()
}

func handleResetScores(client *Client, data json.RawMessage) {
	var payload struct {
		RoomCode string `json:"roomCode"`
	}
	if err := json.Unmarshal(data, &payload); err != nil {
		sendErrorMessage(client, "Invalid reset_scores payload")
		return
	}

	if client.RoomCode == "" || client.RoomCode != payload.RoomCode {
		sendErrorMessage(client, "Not authorized for this room")
		return
	}

	RoomsMutex.Lock()
	room, exists := Rooms[payload.RoomCode]
	if !exists {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Room not found")
		return
	}

	// Host-only authorization check
	if room.HostID != client.ID {
		RoomsMutex.Unlock()
		sendErrorMessage(client, "Only the host can reset scores")
		return
	}

	// Reset all points
	for _, cl := range room.Clients {
		cl.Points = 0
	}

	// Clear active questions/turns
	room.CurrentQuestion = nil
	room.QuestionDrawnAt = time.Time{}
	room.CurrentQuestionPlayerID = ""
	room.CurrentQuestionPoints = 0
	room.CurrentQuestionEffect = ""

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
	RoomsMutex.Unlock()

	// Broadcast scores_reset event
	Broadcast(payload.RoomCode, "scores_reset", map[string]interface{}{
		"users":         usersList,
		"currentTurnId": room.CurrentTurnID,
		"logs":          roomLogs,
	}, "")
}

// updateStatsAndAchievements updates database statistics and checks if any achievements are unlocked
func updateStatsAndAchievements(room *Room, targetClient *Client, qType string, success bool, pointsAwarded int, isSteal bool) {
	if targetClient.UserID == "" {
		return
	}
	userID, err := uuid.Parse(targetClient.UserID)
	if err != nil {
		return
	}

	db := config.DB
	if db == nil {
		return
	}

	// 1. Fetch or create user statistics in database
	var stats models.UserStatistics
	err = db.First(&stats, "user_id = ?", userID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		stats = models.UserStatistics{
			UserID: userID,
		}
		if err := db.Create(&stats).Error; err != nil {
			log.Printf("Error creating user stats: %v", err)
			return
		}
	} else if err != nil {
		log.Printf("Error querying user stats: %v", err)
		return
	}

	// 2. Increment stats
	if success {
		stats.TotalPoints += pointsAwarded
		
		if qType == "TRUTH" {
			stats.TruthCount++
			targetClient.TruthStreak++
			targetClient.DareStreak = 0
		} else if qType == "DARE" {
			stats.DareCount++
			targetClient.DareStreak++
			targetClient.TruthStreak = 0
		}

		if room.CurrentQuestion != nil && room.CurrentQuestion.Category == "Deep/Intimate" {
			stats.DeepCount++
		}
	} else {
		// Reset streaks on failure or timeout
		targetClient.TruthStreak = 0
		targetClient.DareStreak = 0
	}

	if isSteal {
		stats.StealCount++
	}

	// Increment total turns/games played
	stats.TotalGames++

	// Determine if winner (crossed 100 points)
	hasWonGame := targetClient.Points >= 100
	if hasWonGame && success {
		stats.TotalWins++
	}

	if err := db.Save(&stats).Error; err != nil {
		log.Printf("Error saving user stats: %v", err)
		return
	}

	// 3. Helper function to check and award badge
	checkAndUnlock := func(achID string, condition bool) {
		if !condition {
			return
		}

		var ua models.UserAchievement
		err := db.First(&ua, "user_id = ? AND achievement_id = ?", userID, achID).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			// Save unlock record
			unlocked := models.UserAchievement{
				UserID:        userID,
				AchievementID: achID,
				UnlockedAt:    time.Now(),
			}
			if err := db.Create(&unlocked).Error; err == nil {
				// Retrieve details to log
				var ach models.Achievement
				if db.First(&ach, "id = ?", achID).Error == nil {
					// Add an in-game system log announcement
					room.Logs = append(room.Logs, GameLog{
						ID:        uuid.New().String(),
						Player:    "System",
						Type:      "ACHIEVEMENT",
						Content:   fmt.Sprintf("🏆 %s berhasil membuka lencana: %s!", targetClient.Username, ach.Title),
						Timestamp: time.Now(),
					})
				}
			}
		}
	}

	// Validate achievements triggers
	checkAndUnlock("truth_teller_10", targetClient.TruthStreak >= 10)
	checkAndUnlock("daredevil_5", targetClient.DareStreak >= 5)
	checkAndUnlock("steal_king_15", stats.StealCount >= 15)
	checkAndUnlock("first_win", hasWonGame)
	checkAndUnlock("deep_thinker_10", stats.DeepCount >= 10)
}

// incrementHostCountAndCheckAchievement increments host count and checks if party_starter is unlocked
func incrementHostCountAndCheckAchievement(userIDStr string, username string, room *Room) {
	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return
	}

	db := config.DB
	if db == nil {
		return
	}

	// 1. Get or create stats
	var stats models.UserStatistics
	err = db.First(&stats, "user_id = ?", userID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		stats = models.UserStatistics{UserID: userID}
		if err := db.Create(&stats).Error; err != nil {
			log.Printf("Error creating user stats for host: %v", err)
			return
		}
	} else if err != nil {
		log.Printf("Error querying user stats for host: %v", err)
		return
	}

	// 2. Increment host count
	stats.HostCount++
	if err := db.Save(&stats).Error; err != nil {
		log.Printf("Error saving user stats for host: %v", err)
		return
	}

	// 3. Check achievement
	if stats.HostCount >= 5 {
		var ua models.UserAchievement
		err := db.First(&ua, "user_id = ? AND achievement_id = ?", userID, "party_starter").Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			unlocked := models.UserAchievement{
				UserID:        userID,
				AchievementID: "party_starter",
				UnlockedAt:    time.Now(),
			}
			if err := db.Create(&unlocked).Error; err == nil {
				var ach models.Achievement
				if db.First(&ach, "id = ?", "party_starter").Error == nil {
					// Broadcast / append to room logs
					RoomsMutex.Lock()
					room.Logs = append(room.Logs, GameLog{
						ID:        uuid.New().String(),
						Player:    "System",
						Type:      "ACHIEVEMENT",
						Content:   fmt.Sprintf("🏆 %s berhasil membuka lencana: %s!", username, ach.Title),
						Timestamp: time.Now(),
					})
					RoomsMutex.Unlock()
				}
			}
		}
	}
}

// incrementActivityCountAndCheckAchievement increments activity counts (chat/reactions) and unlocks achievements
func incrementActivityCountAndCheckAchievement(userIDStr string, username string, roomCode string, activityType string) {
	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return
	}

	db := config.DB
	if db == nil {
		return
	}

	// 1. Get or create stats
	var stats models.UserStatistics
	err = db.First(&stats, "user_id = ?", userID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		stats = models.UserStatistics{UserID: userID}
		if err := db.Create(&stats).Error; err != nil {
			log.Printf("Error creating user stats for activity: %v", err)
			return
		}
	} else if err != nil {
		log.Printf("Error querying user stats for activity: %v", err)
		return
	}

	achID := ""
	condition := false

	// 2. Increment stats based on activity type
	if activityType == "chat" {
		stats.ChatCount++
		achID = "super_chatty"
		condition = stats.ChatCount >= 50
	} else if activityType == "reaction" {
		stats.ReactionCount++
		achID = "the_reactionist"
		condition = stats.ReactionCount >= 30
	}

	if err := db.Save(&stats).Error; err != nil {
		log.Printf("Error saving user stats for activity: %v", err)
		return
	}

	// 3. Check and unlock achievements
	if achID != "" && condition {
		var ua models.UserAchievement
		err := db.First(&ua, "user_id = ? AND achievement_id = ?", userID, achID).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			unlocked := models.UserAchievement{
				UserID:        userID,
				AchievementID: achID,
				UnlockedAt:    time.Now(),
			}
			if err := db.Create(&unlocked).Error; err == nil {
				var ach models.Achievement
				if db.First(&ach, "id = ?", achID).Error == nil {
					// Broadcast / append to room logs under mutex lock
					RoomsMutex.Lock()
					room, exists := Rooms[roomCode]
					if exists {
						room.Logs = append(room.Logs, GameLog{
							ID:        uuid.New().String(),
							Player:    "System",
							Type:      "ACHIEVEMENT",
							Content:   fmt.Sprintf("🏆 %s berhasil membuka lencana: %s!", username, ach.Title),
							Timestamp: time.Now(),
						})
					}
					RoomsMutex.Unlock()
				}
			}
		}
	}
}
