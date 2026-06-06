package routes

import (
	"crypto/rand"
	"math/big"

	"backend/controllers"
	"backend/middlewares"

	"github.com/gofiber/contrib/websocket"
	"github.com/gofiber/fiber/v2"
)

// GenerateRoomCode generates a random 6-character room code
func GenerateRoomCode() string {
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	b := make([]byte, 6)
	for i := range b {
		num, _ := rand.Int(rand.Reader, big.NewInt(int64(len(chars))))
		b[i] = chars[num.Int64()]
	}
	return string(b)
}

// SetupRoutes registers all application routes
func SetupRoutes(app *fiber.App) {
	// Realtime gameplay via WebSocket
	app.Use("/ws", func(c *fiber.Ctx) error {
		if websocket.IsWebSocketUpgrade(c) {
			return c.Next()
		}
		return fiber.ErrUpgradeRequired
	})
	app.Get("/ws", websocket.New(controllers.GameWebSocketHandler))

	// Base API route
	api := app.Group("/api")

	// Health check
	api.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":  "ok",
			"message": "Truth or Dare Go Fiber server is running",
		})
	})

	// Room creation endpoint
	api.Post("/rooms", func(c *fiber.Ctx) error {
		roomCode := GenerateRoomCode()
		return c.JSON(fiber.Map{
			"roomCode": roomCode,
		})
	})

	// Auth routes (public)
	auth := app.Group("/auth")
	auth.Post("/register", controllers.Register)
	auth.Post("/login", controllers.Login)
	auth.Post("/verify-otp", controllers.VerifyOTP)
	
	// SSO Backendify callback & redirect helper
	auth.Get("/callback", controllers.SSOCallback)
	auth.Get("/sso-login", controllers.SSOAuthorizeRedirect)

	// Protected routes
	protected := app.Group("/api/protected", middlewares.AuthRequired())
	protected.Get("/me", controllers.GetMe)
	protected.Put("/profile", controllers.UpdateProfile)
	protected.Get("/profile/statistics", controllers.GetProfileStatistics)
	protected.Get("/profile/:id/statistics", controllers.GetTargetProfileStatistics)
	protected.Post("/profile/achievements/unlock", controllers.UnlockAchievement)
	protected.Post("/profile/change-password", controllers.ChangePassword)
}
