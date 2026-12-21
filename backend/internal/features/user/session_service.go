package user

import (
	"context"
	"errors"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
)

func (s *userService) Logout(ctx context.Context, _ *struct{}) (*struct{}, error) {
	id, ok := session.UserIDFrom(ctx)
	if !ok {
		return nil, huma.Error401Unauthorized("unauthorized")
	}

	if err := s.repo.BumpTokenVersion(ctx, id); err != nil {
		if errors.Is(err, errs.ErrNotFound) {
			return nil, huma.Error401Unauthorized("unauthorized")
		}
		return nil, errs.HumaError(fmt.Errorf("logout: %w", err))
	}

	return nil, nil
}

// RefreshToken stamps the new token with the version the middleware just
// verified rather than the stored one, so a logout racing this request still
// revokes the token it returns.
func (s *userService) RefreshToken(ctx context.Context, _ *struct{}) (*UserAuthOutput, error) {
	id, ok := session.UserIDFrom(ctx)
	version, hasVersion := session.TokenVersionFrom(ctx)
	if !ok || !hasVersion {
		return nil, huma.Error401Unauthorized("unauthorized")
	}

	user, err := s.repo.GetUserByID(ctx, id)
	if err != nil {
		if errors.Is(err, errs.ErrNotFound) {
			return nil, huma.Error401Unauthorized("unauthorized")
		}
		return nil, errs.HumaError(fmt.Errorf("refresh token: %w", err))
	}

	return s.authOutput(*user, version)
}
