package user

import (
	"errors"
	"fmt"
	"unicode"
	"unicode/utf8"

	"boutline/internal/errs"

	"golang.org/x/crypto/bcrypt"
)

// dummyPasswordHash is a bcrypt hash of a random throwaway string, never a
// real user's password. Login compares against it when the email is unknown
// so the response takes the same time whether or not the email exists.
const dummyPasswordHash = "$2a$10$BvA5cbJFKKsbEK7w6CSxeeAjdG9/A.8z/l5ljcAivmEY7kitMcUv."

const minPasswordLength = 8

// validateNewPassword applies the signup rules. Login skips it so accounts
// created before the rules existed can still sign in.
func validateNewPassword(password string) error {
	hasLetter := false
	hasDigit := false
	for _, r := range password {
		hasLetter = hasLetter || unicode.IsLetter(r)
		hasDigit = hasDigit || unicode.IsDigit(r)
	}

	if utf8.RuneCountInString(password) < minPasswordLength || !hasLetter || !hasDigit {
		return errs.Public(
			fmt.Sprintf("password must be at least %d characters and include a letter and a number", minPasswordLength),
			errs.ErrInvalidInput,
		)
	}

	return nil
}

func hashPassword(password string) (string, error) {
	hashed, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		if errors.Is(err, bcrypt.ErrPasswordTooLong) {
			return "", fmt.Errorf("hash password: %w", errs.Public("password must be at most 72 bytes", errs.ErrInvalidInput))
		}

		return "", fmt.Errorf("hash password: %w", err)
	}

	return string(hashed), nil
}

func passwordMatches(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}
