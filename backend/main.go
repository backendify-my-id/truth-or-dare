package main

import (
	"fmt"
	"log"
	"os"

	"backend/config"
	"backend/routes"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/joho/godotenv"
)

func main() {
	// 1. Load env variables from .env file
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: No .env file found, relying on system environment variables")
	}

	// 2. Initialize Database
	config.ConnectDB()

	// Run seeder automatically when the server is started
	config.SeedQuestions()

	// Check for CLI seed argument (exit early if only seeding was requested)
	for _, arg := range os.Args {
		if arg == "--seed" {
			log.Println("Database seeded. Exiting as requested by --seed flag...")
			os.Exit(0)
		}
	}

	// 3. Initialize Redis
	config.ConnectRedis()

	// 4. Setup Fiber Config
	port := os.Getenv("APP_PORT")
	if port == "" {
		port = "8000"
	}

	trustProxy := os.Getenv("TRUST_PROXY") == "true"

	fiberConfig := fiber.Config{
		AppName:      os.Getenv("APP_NAME"),
		ServerHeader: "Fiber",
	}

	if trustProxy {
		fiberConfig.ProxyHeader = fiber.HeaderXForwardedFor
	}

	app := fiber.New(fiberConfig)

	// 5. Global Middlewares
	app.Use(recover.New())
	app.Use(logger.New())

	// Configure CORS
	corsOrigins := os.Getenv("CORS_ORIGIN")
	if corsOrigins == "" {
		corsOrigins = "http://localhost:5175"
	}
	
	// Convert comma-separated list of origins if there are any
	log.Printf("CORS Allowed Origins: %s", corsOrigins)

	app.Use(cors.New(cors.Config{
		AllowOrigins:     corsOrigins,
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization",
		AllowMethods:     "GET, POST, PUT, DELETE, OPTIONS",
		AllowCredentials: true,
	}))

	// 6. Setup Router
	routes.SetupRoutes(app)

	// 7. Start listening
	addr := fmt.Sprintf(":%s", port)
	log.Printf("Server starting on port %s...", port)
	if err := app.Listen(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
