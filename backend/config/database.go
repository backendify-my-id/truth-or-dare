package config

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"strconv"
	"time"

	"backend/models"

	_ "github.com/lib/pq" // postgres driver for standard sql connection
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

// ConnectDB initializes the database connection, creates it if not exists, and runs migrations
func ConnectDB() {
	var err error

	dbHost := os.Getenv("DB_HOST")
	dbPort := os.Getenv("DB_PORT")
	dbUser := os.Getenv("DB_USER")
	dbPass := os.Getenv("DB_PASSWORD")
	dbName := os.Getenv("DB_NAME")
	dbSchema := os.Getenv("DB_SCHEMA")

	// 1. Ensure the database exists
	err = ensureDatabaseExists(dbHost, dbPort, dbUser, dbPass, dbName)
	if err != nil {
		log.Fatalf("Failed to ensure database exists: %v", err)
	}

	// 2. Connect to the target database with GORM
	dsn := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable search_path=%s",
		dbHost, dbPort, dbUser, dbPass, dbName, dbSchema)

	// Configure GORM logger
	gormConfig := &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	}

	DB, err = gorm.Open(postgres.Open(dsn), gormConfig)
	if err != nil {
		log.Fatalf("Failed to connect to database %s: %v", dbName, err)
	}

	log.Printf("Successfully connected to database: %s", dbName)

	// 3. Configure connection pool
	sqlDB, err := DB.DB()
	if err != nil {
		log.Fatalf("Failed to get sql.DB from GORM: %v", err)
	}

	// Set connection limits as requested
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetMaxOpenConns(20)
	sqlDB.SetConnMaxLifetime(time.Hour)

	log.Println("Connection pool configured: MaxIdleConns=10, MaxOpenConns=20")

	// 4. AutoMigrate tables
	err = DB.AutoMigrate(&models.User{}, &models.Question{})
	if err != nil {
		log.Fatalf("Failed to auto migrate database tables: %v", err)
	}

	log.Println("Database AutoMigrate completed successfully")
}

// ensureDatabaseExists connects to the default 'postgres' database and creates the target database if it does not exist
func ensureDatabaseExists(host, port, user, password, dbName string) error {
	// Connect to default 'postgres' database
	dsnDefault := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=postgres sslmode=disable",
		host, port, user, password)

	db, err := sql.Open("postgres", dsnDefault)
	if err != nil {
		return fmt.Errorf("failed to open connection to postgres database: %w", err)
	}
	defer db.Close()

	// Check if database exists
	var exists bool
	query := "SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = $1)"
	err = db.QueryRow(query, dbName).Scan(&exists)
	if err != nil {
		return fmt.Errorf("failed to check if database exists: %w", err)
	}

	if !exists {
		log.Printf("Database %s does not exist. Creating it...", dbName)
		// CREATE DATABASE cannot be executed within a transaction block, pg_database must be altered
		// We use fmt.Sprintf for database name because parameter placeholders ($1) cannot be used for identifiers like DB names
		// Since dbName comes from a trusted config source, this is fine
		_, err = db.Exec(fmt.Sprintf("CREATE DATABASE \"%s\"", dbName))
		if err != nil {
			return fmt.Errorf("failed to create database %s: %w", dbName, err)
		}
		log.Printf("Database %s successfully created", dbName)
	} else {
		log.Printf("Database %s already exists", dbName)
	}

	return nil
}

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	valStr, exists := os.LookupEnv(key)
	if !exists {
		return fallback
	}
	val, err := strconv.Atoi(valStr)
	if err != nil {
		return fallback
	}
	return val
}
