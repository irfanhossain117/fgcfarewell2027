/** Turn mongoose lean() docs into plain JSON objects with a string `id`. */
export function serialize<T = Record<string, unknown>>(docs: unknown[]): T[] {
  const rows = JSON.parse(JSON.stringify(docs)) as Record<string, unknown>[];
  return rows.map((row) => {
    const { _id, __v, ...rest } = row;
    void __v;
    return { id: String(_id), ...rest } as T;
  });
}
