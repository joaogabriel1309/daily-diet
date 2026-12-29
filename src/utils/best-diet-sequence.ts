/** Maior sequência de refeições dentro da dieta, dada a lista em ordem cronológica. */
export function bestDietSequence(meals: { is_on_diet: boolean }[]) {
  let current = 0;
  let best = 0;

  for (const meal of meals) {
    current = meal.is_on_diet ? current + 1 : 0;
    best = Math.max(best, current);
  }

  return best;
}
