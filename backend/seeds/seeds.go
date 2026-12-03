// Package seeds embeds the sample data so the server can load it without the
// file on disk.
package seeds

import _ "embed"

//go:embed seed.sql
var SQL string
