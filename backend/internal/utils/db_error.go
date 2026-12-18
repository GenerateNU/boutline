package utils

import (
	"errors"
	"fmt"

	"boutline/internal/errs"

	"gorm.io/gorm"
)

// ConstraintMessages is what a client is told when a write breaks one of a
// table's constraints. Name the columns involved so the client knows what to
// fix; an empty message falls back to the sentinel's own generic text.
type ConstraintMessages struct {
	Duplicate  string
	ForeignKey string
	Check      string
}

// TranslateWriteError maps the constraint errors gorm reports on an insert or
// update to API sentinels. The driver error stays wrapped so the log keeps the
// constraint name and errors.As can still reach it.
func TranslateWriteError(op string, messages ConstraintMessages, err error) error {
	switch {
	case errors.Is(err, gorm.ErrDuplicatedKey):
		return fmt.Errorf("%s: %w: %w", op, public(messages.Duplicate, errs.ErrDuplicate), err)
	case errors.Is(err, gorm.ErrForeignKeyViolated):
		return fmt.Errorf("%s: %w: %w", op, public(messages.ForeignKey, errs.ErrInvalidInput), err)
	case errors.Is(err, gorm.ErrCheckConstraintViolated):
		return fmt.Errorf("%s: %w: %w", op, public(messages.Check, errs.ErrInvalidInput), err)
	default:
		return fmt.Errorf("%s: %w", op, err)
	}
}

func TranslateReadError(op string, err error) error {
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return fmt.Errorf("%s: %w", op, errs.ErrNotFound)
	}
	return fmt.Errorf("%s: %w", op, err)
}

// TranslateDeleteError maps a foreign key violation to a conflict: on a delete
// it means another row still references this one under ON DELETE RESTRICT, not
// that the client sent a bad id. conflictMessage tells the client what is
// holding the row.
func TranslateDeleteError(op, conflictMessage string, err error) error {
	if errors.Is(err, gorm.ErrForeignKeyViolated) {
		return fmt.Errorf("%s: %w: %w", op, public(conflictMessage, errs.ErrConflict), err)
	}
	return fmt.Errorf("%s: %w", op, err)
}

func public(message string, sentinel error) error {
	if message == "" {
		return sentinel
	}
	return errs.Public(message, sentinel)
}
