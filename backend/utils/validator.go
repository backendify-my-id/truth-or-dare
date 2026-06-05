package utils

import (
	"regexp"
)

var emailRegex = regexp.MustCompile(`^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,4}$`)

// ValidateEmail checks if an email matches a standard pattern
func ValidateEmail(email string) bool {
	return emailRegex.MatchString(email)
}

// ValidatePassword checks if a password meets the complexity requirements (e.g. min length of 6)
func ValidatePassword(password string) bool {
	return len(password) >= 6
}
