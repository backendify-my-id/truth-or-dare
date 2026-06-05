package services

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"time"

	"backend/config"
	"backend/models"
	"backend/utils"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// JWTClaims defines custom JWT claims
type JWTClaims struct {
	UserID string `json:"user_id"`
	Email  string `json:"email"`
	Role   string `json:"role"`
	jwt.RegisteredClaims
}

// TokenResponse represents response from Backendify token endpoint
type TokenResponse struct {
	AccessToken  string `json:"access_token"`
	IDToken      string `json:"id_token"`
	RefreshToken string `json:"refresh_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	Scope        string `json:"scope"`
}

// GenerateJWT generates a local JWT token for a user
func GenerateJWT(user *models.User) (string, error) {
	secret := os.Getenv("APP_SECRET")
	if secret == "" {
		secret = "default_secret_key_change_me_in_production"
	}

	claims := JWTClaims{
		UserID: user.ID.String(),
		Email:  user.Email,
		Role:   string(user.Role),
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Issuer:    os.Getenv("APP_NAME"),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secret))
}

// ValidateJWT validates local JWT token and returns claims
func ValidateJWT(tokenString string) (*JWTClaims, error) {
	secret := os.Getenv("APP_SECRET")
	if secret == "" {
		secret = "default_secret_key_change_me_in_production"
	}

	token, err := jwt.ParseWithClaims(tokenString, &JWTClaims{}, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(secret), nil
	})

	if err != nil {
		return nil, err
	}

	if claims, ok := token.Claims.(*JWTClaims); ok && token.Valid {
		return claims, nil
	}

	return nil, errors.New("invalid token")
}

// RegisterUser hashes password, creates unverified user, and sends OTP
func RegisterUser(email, password, name string) (*models.User, error) {
	// Check if user already exists
	var existingUser models.User
	if err := config.DB.Where("email = ?", email).First(&existingUser).Error; err == nil {
		return nil, errors.New("email already registered")
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	// Generate OTP code
	otpCode, err := utils.GenerateOTP(6)
	if err != nil {
		return nil, fmt.Errorf("failed to generate OTP: %w", err)
	}

	expiry := time.Now().Add(15 * time.Minute)

	user := &models.User{
		Email:     email,
		Name:      name,
		Password:  string(hashedPassword),
		Role:      models.RoleUser,
		OTP:       otpCode,
		OTPExpiry: &expiry,
	}

	if err := config.DB.Create(user).Error; err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	// Send OTP email
	go func() {
		_ = utils.SendOTPEmail(email, otpCode)
	}()

	return user, nil
}

// LoginUser validates credentials and checks if verification is needed (returns local JWT or triggers OTP)
func LoginUser(email, password string) (*models.User, string, error) {
	var user models.User
	if err := config.DB.Where("email = ?", email).First(&user).Error; err != nil {
		return nil, "", errors.New("invalid email or password")
	}

	if user.SSOSub != "" && user.Password == "" {
		return nil, "", errors.New("this account is linked to SSO. Please use Sign in with Backendify")
	}

	// Compare password
	err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password))
	if err != nil {
		return nil, "", errors.New("invalid email or password")
	}

	// Generate new OTP for every login (dual factor/activation)
	otpCode, err := utils.GenerateOTP(6)
	if err == nil {
		expiry := time.Now().Add(15 * time.Minute)
		config.DB.Model(&user).Updates(map[string]interface{}{
			"otp":        otpCode,
			"otp_expiry": expiry,
		})
		go func() {
			_ = utils.SendOTPEmail(email, otpCode)
		}()
	}

	return &user, otpCode, nil
}

// VerifyOTP validates the OTP and clears it upon success
func VerifyOTP(email, otpCode string) (string, *models.User, error) {
	var user models.User
	if err := config.DB.Where("email = ? AND otp = ?", email, otpCode).First(&user).Error; err != nil {
		return "", nil, errors.New("invalid OTP code")
	}

	if user.OTPExpiry == nil || time.Now().After(*user.OTPExpiry) {
		return "", nil, errors.New("OTP code has expired")
	}

	// Clear OTP
	config.DB.Model(&user).Updates(map[string]interface{}{
		"otp":        "",
		"otp_expiry": nil,
	})

	token, err := GenerateJWT(&user)
	if err != nil {
		return "", nil, err
	}

	return token, &user, nil
}

// ExchangeSSOCode exchanges an auth code for token, calls userinfo, and retrieves/creates a local user profile
func ExchangeSSOCode(code string, verifier string) (*models.User, string, error) {
	clientID := os.Getenv("SSO_CLIENT_ID")
	clientSecret := os.Getenv("SSO_CLIENT_SECRET")
	redirectURI := os.Getenv("SSO_REDIRECT_URI")
	authServer := os.Getenv("SSO_AUTH_SERVER")

	if authServer == "" {
		authServer = "http://localhost:8800"
	}

	// 1. Exchange authorization code for tokens
	tokenEndpoint := fmt.Sprintf("%s/token", authServer)
	payload := map[string]string{
		"grant_type":    "authorization_code",
		"client_id":     clientID,
		"client_secret": clientSecret,
		"code":          code,
		"redirect_uri":  redirectURI,
	}

	if verifier != "" {
		payload["code_verifier"] = verifier
	}

	jsonPayload, err := json.Marshal(payload)
	if err != nil {
		return nil, "", fmt.Errorf("failed to encode token request payload: %w", err)
	}

	resp, err := http.Post(tokenEndpoint, "application/json", bytes.NewBuffer(jsonPayload))
	if err != nil {
		return nil, "", fmt.Errorf("failed to make POST call to token endpoint: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		var errResp map[string]interface{}
		_ = json.NewDecoder(resp.Body).Decode(&errResp)
		return nil, "", fmt.Errorf("token endpoint returned status %d: %v", resp.StatusCode, errResp)
	}

	var tokenResp TokenResponse
	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		return nil, "", fmt.Errorf("failed to decode token response: %w", err)
	}

	// 2. Retrieve userinfo using the Access Token
	userinfoEndpoint := fmt.Sprintf("%s/userinfo", authServer)
	req, err := http.NewRequest("GET", userinfoEndpoint, nil)
	if err != nil {
		return nil, "", fmt.Errorf("failed to create userinfo request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+tokenResp.AccessToken)

	client := &http.Client{Timeout: 10 * time.Second}
	userinfoResp, err := client.Do(req)
	if err != nil {
		return nil, "", fmt.Errorf("failed to execute userinfo request: %w", err)
	}
	defer userinfoResp.Body.Close()

	if userinfoResp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("userinfo endpoint returned non-200 status: %d", userinfoResp.StatusCode)
	}

	var ssoProfile struct {
		Sub      string   `json:"sub"`
		Email    string   `json:"email"`
		Name     string   `json:"name"`
		Picture  string   `json:"picture"`
		Bio      string   `json:"bio"`
		Roles    []string `json:"roles"`
	}

	if err := json.NewDecoder(userinfoResp.Body).Decode(&ssoProfile); err != nil {
		return nil, "", fmt.Errorf("failed to parse userinfo response: %w", err)
	}

	if ssoProfile.Sub == "" || ssoProfile.Email == "" {
		return nil, "", errors.New("invalid profile data received from userinfo endpoint")
	}

	// 3. Find or create the user in local Postgres
	var user models.User
	err = config.DB.Where("sso_sub = ? OR email = ?", ssoProfile.Sub, ssoProfile.Email).First(&user).Error

	if errors.Is(err, gorm.ErrRecordNotFound) {
		// Create new user
		user = models.User{
			ID:      uuid.New(),
			Email:   ssoProfile.Email,
			Name:    ssoProfile.Name,
			Role:    models.RoleUser,
			Picture: ssoProfile.Picture,
			Bio:     ssoProfile.Bio,
			SSOSub:  ssoProfile.Sub,
		}
		
		// Map roles if present in SSO claim
		for _, r := range ssoProfile.Roles {
			if r == "admin" {
				user.Role = models.RoleAdmin
				break
			}
		}

		if err := config.DB.Create(&user).Error; err != nil {
			return nil, "", fmt.Errorf("failed to create local user profile for SSO: %w", err)
		}
	} else if err == nil {
		// Update user info
		updates := map[string]interface{}{
			"name":    ssoProfile.Name,
			"picture": ssoProfile.Picture,
			"bio":     ssoProfile.Bio,
			"sso_sub": ssoProfile.Sub,
		}
		
		// Map roles if present in SSO claim
		for _, r := range ssoProfile.Roles {
			if r == "admin" {
				updates["role"] = models.RoleAdmin
				break
			}
		}

		if err := config.DB.Model(&user).Updates(updates).Error; err != nil {
			return nil, "", fmt.Errorf("failed to update local user profile: %w", err)
		}
	} else {
		return nil, "", fmt.Errorf("database error during user query: %w", err)
	}

	// 4. Generate local JWT for the app session
	localToken, err := GenerateJWT(&user)
	if err != nil {
		return nil, "", fmt.Errorf("failed to generate local application token: %w", err)
	}

	return &user, localToken, nil
}
