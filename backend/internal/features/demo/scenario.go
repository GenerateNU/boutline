package demo

// Scenario is a tournament frozen at one moment, ready for a presenter to carry on from.
type Scenario string

const (
	ScenarioCreated      Scenario = "created"
	ScenarioPoolsStarted Scenario = "pools_started"
	ScenarioPoolsOneLeft Scenario = "pools_one_left"
	ScenarioDEStarted    Scenario = "de_started"
	ScenarioDEFinal      Scenario = "de_final"
)

type scenarioStage int

const (
	stageSetup scenarioStage = iota
	stagePools
	stageTableau
)

// played counts the ended bouts of the scenario's own stage; a tableau scenario also
// has every pool bout ended.
type scenarioSpec struct {
	label  string
	stage  scenarioStage
	played int
}

var scenarioSpecs = map[Scenario]scenarioSpec{
	ScenarioCreated:      {label: "Not started", stage: stageSetup},
	ScenarioPoolsStarted: {label: "Pools underway", stage: stagePools, played: 12},
	ScenarioPoolsOneLeft: {label: "Last pool bout", stage: stagePools, played: poolBoutTotal - 1},
	ScenarioDEStarted:    {label: "Tableau drawn", stage: stageTableau, played: 2},
	ScenarioDEFinal:      {label: "Final to fence", stage: stageTableau, played: 14},
}

func (s Scenario) IsValid() bool {
	_, ok := scenarioSpecs[s]
	return ok
}

func (s Scenario) Label() string {
	return scenarioSpecs[s].label
}

func (s scenarioSpec) boutsPlayed() int {
	if s.stage == stageTableau {
		return poolBoutTotal + s.played
	}
	return s.played
}
