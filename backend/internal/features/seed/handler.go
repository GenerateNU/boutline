// Package seed reloads seeds/seed.sql on request. The seed skips conflicts, so
// every visit is safe to repeat and only restores rows that are missing.
package seed

import (
	"context"
	"fmt"
	"html"
	"io"
	"log/slog"
	"net/http"
	"strings"

	"boutline/seeds"

	"github.com/danielgtaylor/huma/v2"
	"gorm.io/gorm"
)

type SeedHandler struct {
	db *gorm.DB
}

func NewSeedHandler(db *gorm.DB) *SeedHandler {
	return &SeedHandler{db: db}
}

// Statements in seed.sql each end in a semicolon at the end of a line; the
// file's own BEGIN and COMMIT are dropped because Run wraps them in one
// transaction.
func statements() []string {
	var out []string
	for _, stmt := range strings.Split(seeds.SQL, ";\n") {
		stmt = strings.TrimSpace(stmt)
		if stmt == "" || stmt == "BEGIN" || strings.HasPrefix(stmt, "COMMIT") {
			continue
		}
		out = append(out, stmt)
	}
	return out
}

func (h *SeedHandler) Run(_ context.Context, _ *struct{}) (*huma.StreamResponse, error) {
	return &huma.StreamResponse{Body: func(ctx huma.Context) {
		ctx.SetHeader("Content-Type", "text/html; charset=utf-8")
		ctx.SetStatus(http.StatusOK)

		// Fiber cannot flush mid-handler, so its adapter streams through a callback.
		if bs, ok := ctx.(interface{ StreamBody(func(io.Writer)) }); ok {
			bs.StreamBody(func(w io.Writer) { h.seed(ctx.Context(), w) })
			return
		}
		h.seed(ctx.Context(), ctx.BodyWriter())
	}}, nil
}

func (h *SeedHandler) seed(ctx context.Context, w io.Writer) {
	write := func(format string, args ...any) {
		_, _ = fmt.Fprintf(w, format, args...)
		if f, ok := w.(http.Flusher); ok {
			f.Flush()
		}
	}

	stmts := statements()
	write("<!doctype html><title>Seeding</title><body style=\"font-family:monospace\"><h1>Seeding database</h1>\n")

	err := h.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for i, stmt := range stmts {
			result := tx.Exec(stmt)
			if result.Error != nil {
				return result.Error
			}
			label := firstSQLLine(stmt)
			write("<p>[%d/%d] %s: %d rows</p>\n", i+1, len(stmts), html.EscapeString(label), result.RowsAffected)
		}
		return nil
	})
	if err != nil {
		slog.Error("seed database", "err", err)
		write("<p><strong>Failed, nothing was saved.</strong> The server log has the error.</p>\n")
		return
	}
	write("<p><strong>Done.</strong></p>\n")
}

// firstSQLLine skips the leading comments so each step is labelled by its
// statement, like "INSERT INTO users".
func firstSQLLine(stmt string) string {
	for _, line := range strings.Split(stmt, "\n") {
		line = strings.TrimSpace(line)
		if line != "" && !strings.HasPrefix(line, "--") {
			if i := strings.Index(line, "("); i > 0 {
				line = line[:i]
			}
			return strings.TrimSpace(line)
		}
	}
	return stmt
}
