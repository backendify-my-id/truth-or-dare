package middlewares

import (
	"strings"

	"backend/services"
	"backend/utils"

	"github.com/gofiber/fiber/v2"
)

// AuthRequired is the middleware that enforces authentication
func AuthRequired() fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" {
			return utils.Error(c, fiber.StatusUnauthorized, "Authorization header is required")
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			return utils.Error(c, fiber.StatusUnauthorized, "Authorization header format must be Bearer <token>")
		}

		tokenString := parts[1]
		claims, err := services.ValidateJWT(tokenString)
		if err != nil {
			return utils.Error(c, fiber.StatusUnauthorized, "Invalid or expired token: "+err.Error())
		}

		// Store user claims in locals for subsequent handlers
		c.Locals("user", claims)
		
		return c.Next()
	}
}
