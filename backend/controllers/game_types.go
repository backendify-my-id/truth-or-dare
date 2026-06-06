package controllers

import (
	"encoding/json"
	"math/rand"
	"sync"
	"time"

	"backend/models"

	"github.com/gofiber/contrib/websocket"
)

// Global state for game rooms
var (
	RoomsMutex sync.RWMutex
	Rooms      = make(map[string]*Room)
)

// rng is a package-level random source, seeded once at startup
var rng = rand.New(rand.NewSource(time.Now().UnixNano()))
var rngMu sync.Mutex

// Client represents a connected player
type Client struct {
	ID           string          `json:"socketId"`
	Username     string          `json:"username"`
	UserID       string          `json:"userId"`
	Conn         *websocket.Conn `json:"-"`
	RoomCode     string          `json:"-"`
	Points       int             `json:"points"`
	Avatar       string          `json:"avatar"`
	ActiveFrame  string          `json:"activeFrame"`
	PresetAvatar string          `json:"presetAvatar"`
	IsPrivate    bool            `json:"isPrivate"`
	TruthStreak  int             `json:"-"`
	DareStreak   int             `json:"-"`
	mu           sync.Mutex      `json:"-"`
}

// GameLog represents a history entry for a completed turn
type GameLog struct {
	ID        string    `json:"id"`
	Player    string    `json:"player"`
	Type      string    `json:"type"`      // "TRUTH" or "DARE"
	Content   string    `json:"content"`   // The question/challenge text
	Timestamp time.Time `json:"timestamp"`
}

// Room represents a game room session
type Room struct {
	Code                    string             `json:"roomCode"`
	HostID                  string             `json:"hostId"`
	Clients                 map[string]*Client `json:"-"`
	CreatedAt               time.Time          `json:"createdAt"`
	CurrentTurnID           string             `json:"currentTurnId"`
	Logs                    []GameLog          `json:"logs"`
	CurrentQuestion         *models.Question   `json:"currentQuestion"`
	QuestionDrawnAt         time.Time          `json:"questionDrawnAt"`
	CurrentQuestionPlayerID string             `json:"currentQuestionPlayerId"`
	CustomQuestions         []models.Question  `json:"customQuestions"`
	EnabledCategoriesTruth  []string           `json:"enabledCategoriesTruth"`
	EnabledCategoriesDare   []string           `json:"enabledCategoriesDare"`
	CurrentQuestionPoints   int                `json:"currentQuestionPoints"`
	CurrentQuestionEffect   string             `json:"currentQuestionEffect"`
	TimerDuration           int                `json:"timerDuration"` // duration in seconds
}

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
	Avatar   string `json:"avatar"`
	UserID   string `json:"userId"`
}

// RequestSpinPayload definition
type RequestSpinPayload struct {
	RoomCode string `json:"roomCode"`
	Type     string `json:"type"` // "TRUTH", "DARE" or empty/random
}

// ResolveTurnPayload definition
type ResolveTurnPayload struct {
	RoomCode       string `json:"roomCode"`
	TargetPlayerID string `json:"targetPlayerId"`
	Success        bool   `json:"success"`
}

// SendMessagePayload definition
type SendMessagePayload struct {
	RoomCode string `json:"roomCode"`
	Content  string `json:"content"`
}

// SendReactionPayload definition
type SendReactionPayload struct {
	RoomCode string `json:"roomCode"`
	Emoji    string `json:"emoji"`
}
