package utils

import (
	"crypto/rand"
	"io"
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

// GenerateRandomString generates a random string of specified length (for CSRF state, code verifier, etc)
func GenerateRandomString(length int) (string, error) {
	const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~"
	bytes := make([]byte, length)
	if _, err := io.ReadFull(rand.Reader, bytes); err != nil {
		return "", err
	}
	for i, b := range bytes {
		bytes[i] = letters[b%byte(len(letters))]
	}
	return string(bytes), nil
}
