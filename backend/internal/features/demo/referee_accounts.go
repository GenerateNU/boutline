package demo

// The seeded sign-in accounts (seeds/seed.sql); only these or the caller can be made referee,
// since signup is open and a domain match would let anyone in.
var demoRefereeEmails = map[string]bool{
	"alex.morgan@boutline.dev":  true,
	"jordan.lee@boutline.dev":   true,
	"sam.rivera@boutline.dev":   true,
	"taylor.kim@boutline.dev":   true,
	"casey.nguyen@boutline.dev": true,
}
