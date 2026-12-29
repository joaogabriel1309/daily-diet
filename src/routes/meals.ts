import type { FastifyInstance } from "fastify";
import type { Tables } from "knex/types/tables.js";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { knex } from "../database.js";
import { authenticate } from "../middlewares/authenticate.js";
import { bestDietSequence } from "../utils/best-diet-sequence.js";

const mealBodySchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim(),
  // Normaliza para UTC, para que a ordenação por texto seja cronológica.
  date: z.iso
    .datetime({ offset: true })
    .transform((date) => new Date(date).toISOString()),
  isOnDiet: z.boolean(),
});

const mealParamsSchema = z.object({
  id: z.uuid(),
});

function toMealResponse(meal: Tables["meals"]) {
  return {
    id: meal.id,
    name: meal.name,
    description: meal.description,
    date: meal.date,
    isOnDiet: Boolean(meal.is_on_diet), // o SQLite devolve 0 ou 1
  };
}

export async function mealsRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post("/", async (request, reply) => {
    const { isOnDiet, ...data } = mealBodySchema.parse(request.body);
    const id = randomUUID();

    await knex("meals").insert({
      id,
      user_id: request.userId,
      ...data,
      is_on_diet: isOnDiet,
    });

    return reply.status(201).send({ meal: { id, ...data, isOnDiet } });
  });

  app.get("/", async (request) => {
    const meals = await knex("meals")
      .where("user_id", request.userId)
      .orderBy("date", "desc")
      .select();

    return { meals: meals.map(toMealResponse) };
  });

  app.get("/metrics", async (request) => {
    const meals = await knex("meals")
      .where("user_id", request.userId)
      .orderBy("date", "asc")
      .select("is_on_diet");

    const mealsOnDiet = meals.filter((meal) => meal.is_on_diet).length;

    return {
      metrics: {
        totalMeals: meals.length,
        mealsOnDiet,
        mealsOffDiet: meals.length - mealsOnDiet,
        bestDietSequence: bestDietSequence(meals),
      },
    };
  });

  app.get("/:id", async (request, reply) => {
    const { id } = mealParamsSchema.parse(request.params);

    const meal = await knex("meals")
      .where({ id, user_id: request.userId })
      .first();

    if (!meal) {
      return reply.status(404).send({ error: "Meal not found." });
    }

    return { meal: toMealResponse(meal) };
  });

  app.put("/:id", async (request, reply) => {
    const { id } = mealParamsSchema.parse(request.params);
    const { isOnDiet, ...data } = mealBodySchema.parse(request.body);

    const updatedRows = await knex("meals")
      .where({ id, user_id: request.userId })
      .update({ ...data, is_on_diet: isOnDiet });

    if (updatedRows === 0) {
      return reply.status(404).send({ error: "Meal not found." });
    }

    return reply.status(204).send();
  });

  app.delete("/:id", async (request, reply) => {
    const { id } = mealParamsSchema.parse(request.params);

    const deletedRows = await knex("meals")
      .where({ id, user_id: request.userId })
      .delete();

    if (deletedRows === 0) {
      return reply.status(404).send({ error: "Meal not found." });
    }

    return reply.status(204).send();
  });
}
