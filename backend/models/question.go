package models

import (
	"time"
)

// QuestionType defines whether it's truth or dare
type QuestionType string

const (
	TypeTruth QuestionType = "TRUTH"
	TypeDare  QuestionType = "DARE"
)

// Question represents a truth or dare question in the database
type Question struct {
	ID        uint         `gorm:"primaryKey;autoIncrement" json:"id"`
	Type      QuestionType `gorm:"type:varchar(20);not null" json:"type"`
	Content   string       `gorm:"type:text;not null" json:"content"`
	Category  string       `gorm:"type:varchar(50)" json:"category"`
	CreatedAt time.Time    `gorm:"autoCreateTime" json:"created_at"`
}
