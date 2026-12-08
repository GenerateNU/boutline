package boutcache

import (
	"fmt"
	"time"

	"github.com/google/uuid"
)

const TTL = 15 * time.Second

func PoolSheetKey(poolID uuid.UUID) string {
	return fmt.Sprintf("pool:%s:sheet", poolID)
}

func PoolStageBoutsKey(stageID uuid.UUID) string {
	return fmt.Sprintf("pool-stage:%s:bouts", stageID)
}

func TableauKey(directEliminationID uuid.UUID) string {
	return fmt.Sprintf("direct-elimination:%s:tableau", directEliminationID)
}
