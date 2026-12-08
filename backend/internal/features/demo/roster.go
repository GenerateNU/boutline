package demo

import "boutline/internal/features/competitor"

type rosterEntry struct {
	firstName, lastName string
	rating              competitor.Rating
}

// roster lists the fencers strongest first; a fencer's index is their strength.
var roster = []rosterEntry{
	{"Jordan", "Reyes", competitor.RatingA},
	{"Marcus", "Whitfield", competitor.RatingA},
	{"Dmitri", "Volkov", competitor.RatingA},
	{"Elias", "Moreau", competitor.RatingA},
	{"Kenji", "Watanabe", competitor.RatingB},
	{"Tobias", "Lindqvist", competitor.RatingB},
	{"Rafael", "Santos", competitor.RatingB},
	{"Owen", "Gallagher", competitor.RatingB},
	{"Nikhil", "Banerjee", competitor.RatingB},
	{"Felix", "Hartmann", competitor.RatingC},
	{"Mateo", "Fuentes", competitor.RatingC},
	{"Callum", "Briggs", competitor.RatingC},
	{"Anders", "Nyberg", competitor.RatingC},
	{"Samir", "Haddad", competitor.RatingC},
	{"Julian", "Okafor", competitor.RatingC},
	{"Pavel", "Novak", competitor.RatingD},
	{"Isaac", "Goldberg", competitor.RatingD},
	{"Hugo", "Lefevre", competitor.RatingD},
	{"Theo", "Kowalski", competitor.RatingD},
	{"Ravi", "Menon", competitor.RatingD},
	{"Ezra", "Caldwell", competitor.RatingE},
	{"Luca", "Bianchi", competitor.RatingE},
	{"Niko", "Papadakis", competitor.RatingE},
	{"Wesley", "Tran", competitor.RatingE},
}

// Six clubs of four, dealt out so every club has strong and weak fencers.
var clubs = []string{
	"Harbor City Fencing",
	"Granite State Blades",
	"Riverside Fencers",
	"Summit Saber Club",
	"Bayview Fencing Academy",
	"Northfield Fencing",
}
