package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Role defines the user roles
type Role string

const (
	RoleAdmin Role = "admin"
	RoleUser  Role = "user"
)

// User represents the users table in database
type User struct {
	ID        uuid.UUID      `gorm:"type:uuid;primaryKey;" json:"id"`
	Email     string         `gorm:"type:varchar(100);uniqueIndex;not null" json:"email"`
	Name      string         `gorm:"type:varchar(100);not null" json:"name"`
	Password  string         `gorm:"type:varchar(255)" json:"-"` // Password field, nullable for SSO users
	Role      Role           `gorm:"type:varchar(20);default:'user';not null" json:"role"`
	Picture      string         `gorm:"type:varchar(255)" json:"picture"`
	Bio          string         `gorm:"type:text" json:"bio"`
	ActiveFrame  string         `gorm:"type:varchar(50);default:'default';not null" json:"active_frame"`
	PresetAvatar string         `gorm:"type:varchar(100)" json:"preset_avatar"`
	IsPrivate       bool           `gorm:"default:false;not null" json:"is_private"`
	SSOSub          string         `gorm:"type:varchar(100);uniqueIndex" json:"sso_sub,omitempty"` // For mapping Backendify SSO sub
	DefaultSoundOn  bool           `gorm:"default:true;not null" json:"default_sound_on"`
	OTP             string         `gorm:"type:varchar(10)" json:"-"`
	OTPExpiry       *time.Time     `json:"-"`
	CreatedAt       time.Time      `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt       time.Time      `gorm:"autoUpdateTime" json:"updated_at"`
	DeletedAt       gorm.DeletedAt `gorm:"index" json:"-"`
}

// BeforeCreate is a GORM hook to generate UUID before saving user
func (u *User) BeforeCreate(tx *gorm.DB) (err error) {
	if u.ID == uuid.Nil {
		u.ID = uuid.New()
	}
	return
}
