package controllers

import (
	"errors"
	"time"

	"backend/config"
	"backend/models"
	"backend/services"
	"backend/utils"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// UpdateProfileRequest defines the payload for profile updates
type UpdateProfileRequest struct {
	Name            string `json:"name"`
	Bio             string `json:"bio"`
	ActiveFrame     string `json:"active_frame"`
	PresetAvatar    string `json:"preset_avatar"`
	IsPrivate       *bool  `json:"is_private"`
	DefaultSoundOn  *bool  `json:"default_sound_on"`
}

// UpdateProfile updates the current user's profile information
func UpdateProfile(c *fiber.Ctx) error {
	userClaims, ok := c.Locals("user").(*services.JWTClaims)
	if !ok {
		return utils.Error(c, fiber.StatusUnauthorized, "Unauthorized access")
	}

	req := new(UpdateProfileRequest)
	if err := c.BodyParser(req); err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid request body")
	}

	var user models.User
	if err := config.DB.First(&user, "id = ?", userClaims.UserID).Error; err != nil {
		return utils.Error(c, fiber.StatusNotFound, "User not found")
	}

	// Update fields if provided
	if req.Name != "" {
		user.Name = req.Name
	}
	// Bio can be cleared, so check if it's explicitly passed or allow any update
	user.Bio = req.Bio

	if req.ActiveFrame != "" {
		user.ActiveFrame = req.ActiveFrame
	}
	
	if req.PresetAvatar != "" {
		user.PresetAvatar = req.PresetAvatar
	}

	if req.IsPrivate != nil {
		user.IsPrivate = *req.IsPrivate
	}

	if req.DefaultSoundOn != nil {
		user.DefaultSoundOn = *req.DefaultSoundOn
	}

	if err := config.DB.Save(&user).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to update profile: "+err.Error())
	}

	return utils.Success(c, "Profile updated successfully", fiber.Map{
		"user": fiber.Map{
			"id":               user.ID,
			"email":            user.Email,
			"name":             user.Name,
			"role":             user.Role,
			"picture":          user.Picture,
			"bio":              user.Bio,
			"active_frame":     user.ActiveFrame,
			"preset_avatar":    user.PresetAvatar,
			"is_private":       user.IsPrivate,
			"sso_sub":          user.SSOSub,
			"has_password":     user.Password != "",
			"default_sound_on": user.DefaultSoundOn,
		},
	})
}

// GetProfileStatistics retrieves statistics and achievements for the current user
func GetProfileStatistics(c *fiber.Ctx) error {
	userClaims, ok := c.Locals("user").(*services.JWTClaims)
	if !ok {
		return utils.Error(c, fiber.StatusUnauthorized, "Unauthorized access")
	}

	userID, err := uuid.Parse(userClaims.UserID)
	if err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid user ID")
	}

	// 1. Get user statistics (create if not exists)
	var stats models.UserStatistics
	err = config.DB.First(&stats, "user_id = ?", userID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		stats = models.UserStatistics{
			UserID: userID,
		}
		if createErr := config.DB.Create(&stats).Error; createErr != nil {
			return utils.Error(c, fiber.StatusInternalServerError, "Failed to initialize statistics: "+createErr.Error())
		}
	} else if err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to query statistics: "+err.Error())
	}

	// 2. Get unlocked achievements
	var userAchievements []models.UserAchievement
	if err := config.DB.Preload("Achievement").Find(&userAchievements, "user_id = ?", userID).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to query achievements: "+err.Error())
	}

	// 3. Get all achievements to show locked ones too
	var allAchievements []models.Achievement
	if err := config.DB.Find(&allAchievements).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to query all achievements: "+err.Error())
	}

	return utils.Success(c, "Profile statistics retrieved successfully", fiber.Map{
		"statistics":   stats,
		"unlocked":     userAchievements,
		"achievements": allAchievements,
	})
}

// UnlockAchievementRequest defines the request body for manually unlocking an achievement
type UnlockAchievementRequest struct {
	AchievementID string `json:"achievement_id" xml:"achievement_id" form:"achievement_id"`
}

// UnlockAchievement unlocks a specific achievement manually for the current user
func UnlockAchievement(c *fiber.Ctx) error {
	userClaims, ok := c.Locals("user").(*services.JWTClaims)
	if !ok {
		return utils.Error(c, fiber.StatusUnauthorized, "Unauthorized access")
	}

	userID, err := uuid.Parse(userClaims.UserID)
	if err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid user ID")
	}

	req := new(UnlockAchievementRequest)
	if err := c.BodyParser(req); err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid request body")
	}

	if req.AchievementID == "" {
		return utils.Error(c, fiber.StatusBadRequest, "Achievement ID is required")
	}

	db := config.DB
	
	// 1. Verify achievement exists
	var ach models.Achievement
	if err := db.First(&ach, "id = ?", req.AchievementID).Error; err != nil {
		return utils.Error(c, fiber.StatusNotFound, "Achievement not found")
	}

	// 2. Check if already unlocked
	var ua models.UserAchievement
	err = db.First(&ua, "user_id = ? AND achievement_id = ?", userID, req.AchievementID).Error
	if err == nil {
		// Already unlocked, return success silently (idempotent)
		return utils.Success(c, "Achievement already unlocked", fiber.Map{
			"unlocked": true,
		})
	}

	// 3. Unlock achievement
	ua = models.UserAchievement{
		UserID:        userID,
		AchievementID: req.AchievementID,
		UnlockedAt:    time.Now(),
	}
	if err := db.Create(&ua).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to unlock achievement: "+err.Error())
	}

	return utils.Success(c, "Achievement unlocked successfully", fiber.Map{
		"unlocked":    true,
		"achievement": ach,
	})
}

// ChangePasswordRequest defines request body for password change
type ChangePasswordRequest struct {
	CurrentPassword string `json:"current_password"`
	NewPassword     string `json:"new_password"`
}

// ChangePassword changes the authenticated user's password
func ChangePassword(c *fiber.Ctx) error {
	userClaims, ok := c.Locals("user").(*services.JWTClaims)
	if !ok {
		return utils.Error(c, fiber.StatusUnauthorized, "Unauthorized access")
	}

	req := new(ChangePasswordRequest)
	if err := c.BodyParser(req); err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid request body")
	}

	if req.NewPassword == "" {
		return utils.Error(c, fiber.StatusBadRequest, "New password is required")
	}

	if len(req.NewPassword) < 6 {
		return utils.Error(c, fiber.StatusBadRequest, "New password must be at least 6 characters long")
	}

	var user models.User
	if err := config.DB.First(&user, "id = ?", userClaims.UserID).Error; err != nil {
		return utils.Error(c, fiber.StatusNotFound, "User not found")
	}

	// If user already has a password, verify CurrentPassword
	if user.Password != "" {
		if req.CurrentPassword == "" {
			return utils.Error(c, fiber.StatusBadRequest, "Current password is required")
		}
		err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.CurrentPassword))
		if err != nil {
			return utils.Error(c, fiber.StatusUnauthorized, "Kata sandi saat ini salah")
		}
	}

	// Hash and save new password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Gagal memproses kata sandi baru")
	}

	user.Password = string(hashedPassword)
	if err := config.DB.Save(&user).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Gagal menyimpan kata sandi baru")
	}

	return utils.Success(c, "Kata sandi berhasil diubah", nil)
}

// GetTargetProfileStatistics retrieves statistics and achievements for a target user ID, checking their privacy settings first
func GetTargetProfileStatistics(c *fiber.Ctx) error {
	userClaims, ok := c.Locals("user").(*services.JWTClaims)
	if !ok {
		return utils.Error(c, fiber.StatusUnauthorized, "Unauthorized access")
	}

	targetIDStr := c.Params("id")
	targetID, err := uuid.Parse(targetIDStr)
	if err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid target user ID")
	}

	db := config.DB

	// 1. Fetch the target user profile
	var targetUser models.User
	if err := db.First(&targetUser, "id = ?", targetID).Error; err != nil {
		return utils.Error(c, fiber.StatusNotFound, "User not found")
	}

	// 2. Check privacy settings: if private AND not current user, block access
	isSelf := userClaims.UserID == targetIDStr
	if targetUser.IsPrivate && !isSelf {
		return utils.Success(c, "Profile is private", fiber.Map{
			"is_private": true,
			"user": fiber.Map{
				"name":         targetUser.Name,
				"preset_avatar": targetUser.PresetAvatar,
				"active_frame":  targetUser.ActiveFrame,
			},
		})
	}

	// 3. Fetch statistics
	var stats models.UserStatistics
	err = db.First(&stats, "user_id = ?", targetID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		stats = models.UserStatistics{
			UserID: targetID,
		}
		if createErr := db.Create(&stats).Error; createErr != nil {
			return utils.Error(c, fiber.StatusInternalServerError, "Failed to initialize statistics: "+createErr.Error())
		}
	} else if err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to query statistics: "+err.Error())
	}

	// 4. Get unlocked achievements
	var userAchievements []models.UserAchievement
	if err := db.Preload("Achievement").Find(&userAchievements, "user_id = ?", targetID).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to query achievements: "+err.Error())
	}

	// 5. Get all achievements
	var allAchievements []models.Achievement
	if err := db.Find(&allAchievements).Error; err != nil {
		return utils.Error(c, fiber.StatusInternalServerError, "Failed to query all achievements: "+err.Error())
	}

	return utils.Success(c, "Profile statistics retrieved successfully", fiber.Map{
		"is_private":   false,
		"user": fiber.Map{
			"name":         targetUser.Name,
			"bio":          targetUser.Bio,
			"preset_avatar": targetUser.PresetAvatar,
			"active_frame":  targetUser.ActiveFrame,
		},
		"statistics":   stats,
		"unlocked":     userAchievements,
		"achievements": allAchievements,
	})
}

