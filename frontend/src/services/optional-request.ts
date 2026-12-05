// Secondary data: failure hides it, not the page.
export async function optionalRequest<T>(
  request: Promise<T>,
): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    console.error("optional request failed", error);
    return null;
  }
}
