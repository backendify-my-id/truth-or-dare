package utils

import (
	"github.com/gofiber/fiber/v2"
)

// Response represents the standard JSON response format
type Response struct {
	Success bool        `json:"success"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

// JSONResponse sends a standardized JSON response
func JSONResponse(c *fiber.Ctx, status int, success bool, message string, data interface{}) error {
	return c.Status(status).JSON(Response{
		Success: success,
		Message: message,
		Data:    data,
	})
}

// Success is a helper for successful operations
func Success(c *fiber.Ctx, message string, data interface{}) error {
	return JSONResponse(c, fiber.StatusOK, true, message, data)
}

// Error is a helper for failed operations
func Error(c *fiber.Ctx, status int, message string) error {
	return JSONResponse(c, status, false, message, nil)
}
