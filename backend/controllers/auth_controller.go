package controllers

import (
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"log"
	"net/url"
	"os"

	"backend/config"
	"backend/models"
	"backend/services"
	"backend/utils"

	"github.com/gofiber/fiber/v2"
)

// RegisterRequest defines the payload for registration
type RegisterRequest struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginRequest defines the payload for login
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// VerifyOTPRequest defines the payload for OTP verification
type VerifyOTPRequest struct {
	Email string `json:"email"`
	OTP   string `json:"otp"`
}

// Register handler
func Register(c *fiber.Ctx) error {
	req := new(RegisterRequest)
	if err := c.BodyParser(req); err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid request body")
	}

	if req.Name == "" || req.Email == "" || req.Password == "" {
		return utils.Error(c, fiber.StatusBadRequest, "Name, email, and password are required")
	}

	if !utils.ValidateEmail(req.Email) {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid email format")
	}

	if !utils.ValidatePassword(req.Password) {
		return utils.Error(c, fiber.StatusBadRequest, "Password must be at least 6 characters long")
	}

	user, err := services.RegisterUser(req.Email, req.Password, req.Name)
	if err != nil {
		return utils.Error(c, fiber.StatusBadRequest, err.Error())
	}

	return utils.Success(c, "Registration successful. Please verify OTP sent to your email.", fiber.Map{
		"email": user.Email,
		"name":  user.Name,
	})
}

// Login handler (sends OTP)
func Login(c *fiber.Ctx) error {
	req := new(LoginRequest)
	if err := c.BodyParser(req); err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid request body")
	}

	if req.Email == "" || req.Password == "" {
		return utils.Error(c, fiber.StatusBadRequest, "Email and password are required")
	}

	user, _, err := services.LoginUser(req.Email, req.Password)
	if err != nil {
		return utils.Error(c, fiber.StatusUnauthorized, err.Error())
	}

	// Security: Do NOT log OTP values in production — only log that it was sent
	log.Printf("Login OTP sent to user %s", user.Email)

	return utils.Success(c, "Verification OTP code sent to your email", fiber.Map{
		"email": user.Email,
	})
}

// VerifyOTP handler (exchanges OTP for JWT token)
func VerifyOTP(c *fiber.Ctx) error {
	req := new(VerifyOTPRequest)
	if err := c.BodyParser(req); err != nil {
		return utils.Error(c, fiber.StatusBadRequest, "Invalid request body")
	}

	if req.Email == "" || req.OTP == "" {
		return utils.Error(c, fiber.StatusBadRequest, "Email and OTP code are required")
	}

	token, user, err := services.VerifyOTP(req.Email, req.OTP)
	if err != nil {
		return utils.Error(c, fiber.StatusUnauthorized, err.Error())
	}

	return utils.Success(c, "OTP verified successfully. Login success.", fiber.Map{
		"token": token,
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
			"default_sound_on": user.DefaultSoundOn,
		},
	})
}

// SSOAuthorizeRedirect initiates auth flow from backend (optional helper)
func SSOAuthorizeRedirect(c *fiber.Ctx) error {
	clientID := os.Getenv("SSO_CLIENT_ID")
	redirectURI := os.Getenv("SSO_REDIRECT_URI")
	authServer := os.Getenv("SSO_AUTH_SERVER")

	state, _ := utils.GenerateRandomString(16)
	verifier, _ := utils.GenerateRandomString(43)
	
	// Compute SHA256 code challenge for PKCE
	h := sha256.New()
	h.Write([]byte(verifier))
	challenge := base64.RawURLEncoding.EncodeToString(h.Sum(nil))

	// Create code challenge (we can use SHA256 code challenge method on client side or compute it)
	// But in this helper, we'll store verifier and state in cookies
	c.Cookie(&fiber.Cookie{
		Name:     "pkce_state",
		Value:    state,
		Path:     "/",
		MaxAge:   3600,
		HTTPOnly: true,
	})

	c.Cookie(&fiber.Cookie{
		Name:     "pkce_verifier",
		Value:    verifier,
		Path:     "/",
		MaxAge:   3600,
		HTTPOnly: true,
	})

	authURL := fmt.Sprintf("%s/authorize?client_id=%s&redirect_uri=%s&response_type=code&scope=openid+email+profile+roles&state=%s&code_challenge=%s&code_challenge_method=S256",
		authServer, clientID, url.QueryEscape(redirectURI), state, challenge)

	return c.Redirect(authURL)
}

// SSOCallback handles the redirect from Backendify IdP
func SSOCallback(c *fiber.Ctx) error {
	code := c.Query("code")
	state := c.Query("state")

	if code == "" {
		return utils.Error(c, fiber.StatusBadRequest, "Authorization code is missing")
	}

	// 1. Validate state parameter for CSRF mitigation
	cookieState := c.Cookies("pkce_state")
	if cookieState == "" {
		// Fallback: If CSRF state isn't found in cookies, try reading from other channels or standard local state
		log.Println("CSRF state cookie is missing from request")
	} else if state != cookieState {
		return utils.Error(c, fiber.StatusForbidden, "Invalid CSRF state parameter. Authentication aborted.")
	}

	// 2. Retrieve the PKCE code_verifier
	verifier := c.Cookies("pkce_verifier")
	if verifier == "" {
		log.Println("Warning: PKCE code_verifier cookie is missing, will attempt client_secret exchange")
	}

	// 3. Exchange authorization code for access token and user profile
	user, token, err := services.ExchangeSSOCode(code, verifier)
	if err != nil {
		log.Printf("Failed to exchange SSO code: %v", err)
		return utils.Error(c, fiber.StatusInternalServerError, "SSO exchange failed: "+err.Error())
	}

	// 4. Redirect browser back to React SPA with the local token and user info
	// The client URL can be configured via environment
	frontendURL := os.Getenv("CORS_ORIGIN")
	if frontendURL == "" {
		frontendURL = "http://localhost:5175"
	}
	// Take first if it's a comma-separated list
	// e.g. "http://localhost:5173,http://192.168.1.11:8081"
	// split on comma
	var targetFrontend string
	for i, char := range frontendURL {
		if char == ',' {
			targetFrontend = frontendURL[:i]
			break
		}
	}
	if targetFrontend == "" {
		targetFrontend = frontendURL
	}

	// Clear the PKCE cookies
	c.Cookie(&fiber.Cookie{
		Name:     "pkce_state",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HTTPOnly: true,
	})
	c.Cookie(&fiber.Cookie{
		Name:     "pkce_verifier",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HTTPOnly: true,
	})

	// Redirect to the frontend sso callback page with query parameters
	redirectURL := fmt.Sprintf("%s/sso-callback?token=%s&email=%s&name=%s&role=%s&id=%s",
		targetFrontend,
		token,
		url.QueryEscape(user.Email),
		url.QueryEscape(user.Name),
		url.QueryEscape(string(user.Role)),
		url.QueryEscape(user.ID.String()),
	)

	log.Printf("SSO login successful for %s. Redirecting to %s", user.Email, targetFrontend)
	return c.Redirect(redirectURL)
}

// GetMe retrieves the currently authenticated user
func GetMe(c *fiber.Ctx) error {
	userClaims, ok := c.Locals("user").(*services.JWTClaims)
	if !ok {
		return utils.Error(c, fiber.StatusUnauthorized, "Unauthorized access")
	}

	var user models.User
	if err := config.DB.First(&user, "id = ?", userClaims.UserID).Error; err != nil {
		return utils.Error(c, fiber.StatusNotFound, "User not found")
	}

	// Return fresh user data from database
	return utils.Success(c, "User profile retrieved successfully", fiber.Map{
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
			"default_sound_on": user.DefaultSoundOn,
		},
	})
}
