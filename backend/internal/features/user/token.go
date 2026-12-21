package user

import (
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

const (
	UserTokenTTL = 24 * time.Hour
	// UserBearerScheme is the OpenAPI security scheme server.CreateApp registers.
	UserBearerScheme = "bearer"
)

// UserBearerSecurity marks a read operation as needing a bearer token; writes
// need one already unless they opt out with an empty Security.
func UserBearerSecurity() []map[string][]string {
	return []map[string][]string{{UserBearerScheme: {}}}
}

// UserTokenManager issues the bearer tokens signup and login hand out, and
// verifies the ones the auth middleware receives.
type UserTokenManager struct {
	secret []byte
	ttl    time.Duration
}

func NewUserTokenManager(secret string, ttl time.Duration) *UserTokenManager {
	return &UserTokenManager{secret: []byte(secret), ttl: ttl}
}

// userClaims carries the user's token_version as "ver"; the auth middleware
// refuses a token whose version no longer matches. A token issued before
// versions existed parses as 0, the column's default, so it stays valid.
type userClaims struct {
	jwt.RegisteredClaims
	Version int `json:"ver"`
}

func (m *UserTokenManager) IssueToken(userID uuid.UUID, version int) (string, error) {
	now := time.Now()
	claims := userClaims{
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   userID.String(),
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(m.ttl)),
		},
		Version: version,
	}

	signed, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(m.secret)
	if err != nil {
		return "", fmt.Errorf("sign token: %w", err)
	}

	return signed, nil
}

// ParseToken returns the token's user and version. It accepts HS256 only, so a
// token claiming "none" or another algorithm is rejected rather than verified
// with the wrong scheme.
func (m *UserTokenManager) ParseToken(raw string) (uuid.UUID, int, error) {
	var claims userClaims
	_, err := jwt.ParseWithClaims(raw, &claims, func(*jwt.Token) (any, error) {
		return m.secret, nil
	}, jwt.WithValidMethods([]string{"HS256"}), jwt.WithExpirationRequired())
	if err != nil {
		return uuid.Nil, 0, fmt.Errorf("parse token: %w", err)
	}

	userID, err := uuid.Parse(claims.Subject)
	if err != nil {
		return uuid.Nil, 0, fmt.Errorf("parse token subject: %w", err)
	}

	return userID, claims.Version, nil
}
