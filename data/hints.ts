/**
 * Teclas que sobran: letras de distracción, o copias de más de una letra de la palabra. De cada letra se ofrecen antes
 * las que están en el teclado; solo si están todas puestas, las de casillas equivocadas. Nunca una bien colocada.
 */
export const spareKeys = (
  keys: readonly { letter: string; used: boolean; removed?: boolean }[],
  word: readonly string[],
  boxes: readonly string[],
  /** Qué tecla llenó cada casilla. */
  sources: readonly (number | null)[]
): number[] => {
  const right = new Set(sources.filter((source, box) => source !== null && boxes[box] === word[box]));
  const groups = new Map<string, number[]>();
  keys.forEach((key, i) => {
    if (!key.removed) groups.set(key.letter, [...(groups.get(key.letter) ?? []), i]);
  });
  const spare: number[] = [];
  for (const [letter, group] of groups) {
    if (group.length <= word.filter((l) => l === letter).length) continue;
    const free = group.filter((i) => !keys[i].used);
    spare.push(...(free.length > 0 ? free : group.filter((i) => !right.has(i))));
  }
  return spare;
};
