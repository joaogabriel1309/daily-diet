import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { createUser, setupApp } from "./setup.js";

type Cookies = { sessionId: string };

const lunch = {
  name: "Almoço",
  description: "Arroz, feijão e frango",
  date: "2026-12-29T12:00:00.000Z",
  isOnDiet: true,
};

async function createMeal(cookies: Cookies, data: Partial<typeof lunch> = {}) {
  const response = await app.inject({
    method: "POST",
    url: "/meals",
    cookies,
    payload: { ...lunch, ...data },
  });

  expect(response.statusCode).toBe(201);

  return response.json().meal.id as string;
}

describe("meals", () => {
  setupApp();

  it("exige um usuário identificado", async () => {
    const withoutCookie = await app.inject({ url: "/meals" });
    const unknownSession = await app.inject({
      url: "/meals",
      cookies: { sessionId: "unknown" },
    });

    expect(withoutCookie.statusCode).toBe(401);
    expect(unknownSession.statusCode).toBe(401);
  });

  it("registra e visualiza uma refeição, normalizando a data para UTC", async () => {
    const cookies = await createUser();
    const id = await createMeal(cookies, { date: "2026-12-29T09:00:00-03:00" });

    const response = await app.inject({ url: `/meals/${id}`, cookies });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ meal: { id, ...lunch } });
  });

  it("rejeita uma refeição inválida", async () => {
    const cookies = await createUser();
    const response = await app.inject({
      method: "POST",
      url: "/meals",
      cookies,
      payload: { ...lunch, date: "ontem" },
    });

    expect(response.statusCode).toBe(400);
  });

  it("lista somente as refeições do usuário", async () => {
    const john = await createUser();
    const mary = await createUser("mary@example.com");
    const id = await createMeal(john);
    await createMeal(mary);

    const response = await app.inject({ url: "/meals", cookies: john });

    expect(response.json()).toEqual({ meals: [{ id, ...lunch }] });
  });

  it("edita todos os dados de uma refeição", async () => {
    const cookies = await createUser();
    const id = await createMeal(cookies);
    const payload = {
      name: "Jantar",
      description: "Pizza",
      date: "2026-12-29T22:00:00.000Z",
      isOnDiet: false,
    };

    const response = await app.inject({
      method: "PUT",
      url: `/meals/${id}`,
      cookies,
      payload,
    });
    const updated = await app.inject({ url: `/meals/${id}`, cookies });

    expect(response.statusCode).toBe(204);
    expect(updated.json()).toEqual({ meal: { id, ...payload } });
  });

  it("apaga uma refeição", async () => {
    const cookies = await createUser();
    const id = await createMeal(cookies);

    const response = await app.inject({
      method: "DELETE",
      url: `/meals/${id}`,
      cookies,
    });
    const deleted = await app.inject({ url: `/meals/${id}`, cookies });

    expect(response.statusCode).toBe(204);
    expect(deleted.statusCode).toBe(404);
  });

  it("não deixa acessar a refeição de outro usuário", async () => {
    const john = await createUser();
    const mary = await createUser("mary@example.com");
    const id = await createMeal(john);
    const url = `/meals/${id}`;

    const responses = [
      await app.inject({ url, cookies: mary }),
      await app.inject({
        method: "PUT",
        url,
        cookies: mary,
        payload: { ...lunch, name: "Alterada" },
      }),
      await app.inject({ method: "DELETE", url, cookies: mary }),
    ];
    const untouched = await app.inject({ url, cookies: john });

    expect(responses.map((r) => r.statusCode)).toEqual([404, 404, 404]);
    expect(untouched.json()).toEqual({ meal: { id, ...lunch } });
  });

  it("calcula as métricas pela data da refeição, não pela ordem de cadastro", async () => {
    const john = await createUser();
    const mary = await createUser("mary@example.com");
    await createMeal(mary);

    // Em ordem cronológica: dentro, fora, dentro, dentro, fora
    const meals: [hour: string, isOnDiet: boolean][] = [
      ["15", true],
      ["09", false],
      ["20", false],
      ["12", true],
      ["07", true],
    ];
    for (const [hour, isOnDiet] of meals) {
      await createMeal(john, { date: `2026-12-29T${hour}:00:00Z`, isOnDiet });
    }

    const response = await app.inject({ url: "/meals/metrics", cookies: john });

    expect(response.json()).toEqual({
      metrics: {
        totalMeals: 5,
        mealsOnDiet: 3,
        mealsOffDiet: 2,
        bestDietSequence: 2,
      },
    });
  });

  it("devolve métricas zeradas para quem não tem refeições", async () => {
    const cookies = await createUser();
    const response = await app.inject({ url: "/meals/metrics", cookies });

    expect(response.json().metrics).toEqual({
      totalMeals: 0,
      mealsOnDiet: 0,
      mealsOffDiet: 0,
      bestDietSequence: 0,
    });
  });
});
