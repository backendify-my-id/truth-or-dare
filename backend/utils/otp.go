package utils

import (
	"crypto/rand"
	"math/big"
)

// GenerateOTP generates a cryptographically secure numeric OTP of the specified length
func GenerateOTP(length int) (string, error) {
	const table = "0123456789"
	otp := make([]byte, length)
	
	// Read random bytes
	for i := 0; i < length; i++ {
		num, err := rand.Int(rand.Reader, big.NewInt(int64(len(table))))
		if err != nil {
			return "", err
		}
		otp[i] = table[num.Int64()]
	}
	
	return string(otp), nil
}

// GenerateRandomString generates a cryptographically secure random string of
// specified length. Uses crypto/rand with uniform distribution (no modulo bias).
// Suitable for CSRF state parameters, PKCE code verifiers, and similar tokens.
func GenerateRandomString(length int) (string, error) {
	const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~"
	result := make([]byte, length)
	for i := range result {
		num, err := rand.Int(rand.Reader, big.NewInt(int64(len(letters))))
		if err != nil {
			return "", err
		}
		result[i] = letters[num.Int64()]
	}
	return string(result), nil
}
