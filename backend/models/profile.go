package models

import (
	"time"

	"github.com/google/uuid"
)

// UserStatistics stores game metrics for a user
type UserStatistics struct {
	UserID      uuid.UUID `gorm:"type:uuid;primaryKey" json:"user_id"`
	TotalGames  int       `gorm:"default:0" json:"total_games"`
	TotalWins   int       `gorm:"default:0" json:"total_wins"`
	TruthCount  int       `gorm:"default:0" json:"truth_count"`
	DareCount   int       `gorm:"default:0" json:"dare_count"`
	TotalPoints   int       `gorm:"default:0" json:"total_points"`
	StealCount    int       `gorm:"default:0" json:"steal_count"`
	HostCount     int       `gorm:"default:0" json:"host_count"`
	DeepCount     int       `gorm:"default:0" json:"deep_count"`
	ChatCount     int       `gorm:"default:0" json:"chat_count"`
	ReactionCount int       `gorm:"default:0" json:"reaction_count"`
	UpdatedAt     time.Time `gorm:"autoUpdateTime" json:"updated_at"`
}

// Achievement defines unlockable awards in the game
type Achievement struct {
	ID          string    `gorm:"type:varchar(50);primaryKey" json:"id"`
	Title       string    `gorm:"type:varchar(100);not null" json:"title"`
	Description string    `gorm:"type:text;not null" json:"description"`
	Icon        string    `gorm:"type:varchar(255)" json:"icon"`
	CreatedAt   time.Time `gorm:"autoCreateTime" json:"created_at"`
}

// UserAchievement mapping of unlocked achievements by users
type UserAchievement struct {
	UserID        uuid.UUID   `gorm:"type:uuid;primaryKey" json:"user_id"`
	AchievementID string      `gorm:"type:varchar(50);primaryKey" json:"achievement_id"`
	UnlockedAt    time.Time   `gorm:"autoCreateTime" json:"unlocked_at"`
	Achievement   Achievement `gorm:"foreignKey:AchievementID" json:"achievement"`
}
