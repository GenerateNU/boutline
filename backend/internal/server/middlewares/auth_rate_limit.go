package middlewares

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/limiter"
)

const (
	authRateLimitWindow = time.Minute
	problemContentType  = "application/problem+json"
)

// NewAuthRateLimiter caps failed login and signup attempts per email.
func NewAuthRateLimiter(maxPerMinute int) fiber.Handler {
	return limiter.New(limiter.Config{
		Max:        maxPerMinute,
		Expiration: authRateLimitWindow,
		// Per email, not IP: the frontend server makes every call, so IPs are shared.
		KeyGenerator:           authRateLimitKey,
		SkipSuccessfulRequests: true,
		LimitReached: func(c *fiber.Ctx) error {
			if err := c.Status(http.StatusTooManyRequests).JSON(&huma.ErrorModel{
				Status: http.StatusTooManyRequests,
				Title:  http.StatusText(http.StatusTooManyRequests),
				Detail: "too many attempts; try again in a minute",
			}); err != nil {
				return err
			}
			c.Set(fiber.HeaderContentType, problemContentType)
			return nil
		},
	})
}

func authRateLimitKey(c *fiber.Ctx) string {
	var body struct {
		Email string `json:"email"`
	}
	if err := json.Unmarshal(c.Body(), &body); err != nil {
		return c.IP()
	}

	email := strings.ToLower(strings.TrimSpace(body.Email))
	if email == "" {
		return c.IP()
	}
	return email
}
