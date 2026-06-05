package utils

import (
	"fmt"
	"net/smtp"
	"os"
)

// SendEmail sends a raw email using SMTP
func SendEmail(to, subject, body string) error {
	smtpHost := os.Getenv("SMTP_HOST")
	smtpPort := os.Getenv("SMTP_PORT")
	smtpUser := os.Getenv("SMTP_USER")
	smtpPass := os.Getenv("SMTP_PASS")

	// If SMTP parameters are missing, log and skip (for local test convenience)
	if smtpHost == "" || smtpPort == "" || smtpUser == "" || smtpPass == "" {
		fmt.Printf("SMTP configuration missing. Email not sent. Subject: %s, To: %s, Body: %s\n", subject, to, body)
		return nil
	}

	auth := smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)
	
	// Prepare headers and message body
	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	msg := []byte(fmt.Sprintf("To: %s\r\nSubject: %s\r\n%s%s\r\n", to, subject, mime, body))
	
	addr := fmt.Sprintf("%s:%s", smtpHost, smtpPort)
	err := smtp.SendMail(addr, auth, smtpUser, []string{to}, msg)
	if err != nil {
		return fmt.Errorf("failed to send SMTP email: %w", err)
	}

	return nil
}

// SendOTPEmail sends an OTP verification code to a user
func SendOTPEmail(to, otp string) error {
	subject := "Backendify - OTP Verification Code"
	body := fmt.Sprintf(`
		<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
			<h2 style="color: #6c5ce7; text-align: center;">Backendify Authentication</h2>
			<p>Hello,</p>
			<p>Here is your One-Time Password (OTP) to complete your login/registration process. This code will expire shortly.</p>
			<div style="background-color: #f9f9f9; border-radius: 5px; padding: 15px; text-align: center; margin: 20px 0;">
				<span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #d63031;">%s</span>
			</div>
			<p>If you did not request this OTP, please ignore this email or contact support if you suspect unauthorized access.</p>
			<hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
			<p style="font-size: 12px; color: #777777; text-align: center;">This is an automated message, please do not reply.</p>
		</div>
	`, otp)

	return SendEmail(to, subject, body)
}
