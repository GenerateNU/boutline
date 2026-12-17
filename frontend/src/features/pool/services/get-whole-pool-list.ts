import { PoolBoardList } from "@/features/pool/types/pool-board";
import { getAllPages } from "@/services/get-all-pages";

// Options come only with the first page, so keep it and swap in every page's pools.
export async function getWholePoolList(getPage: (offset: number) => Promise<PoolBoardList>): Promise<PoolBoardList> {
  const first = await getPage(0);
  const data = await getAllPages((offset) => (offset === 0 ? Promise.resolve(first) : getPage(offset)));
  return { ...first, data };
}
