import type { FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { knex } from "../database.js";

export async function usersRoutes(app: FastifyInstance) {
  app.post("/", async (request, reply) => {
    const createUserBodySchema = z.object({
      name: z.string().trim().min(1),
      email: z.string().trim().toLowerCase().pipe(z.email()),
    });

    const { name, email } = createUserBodySchema.parse(request.body);

    const userWithSameEmail = await knex("users").where("email", email).first();

    if (userWithSameEmail) {
      return reply.status(409).send({ error: "E-mail already in use." });
    }

    const id = randomUUID();
    const sessionId = randomUUID();

    await knex("users").insert({ id, session_id: sessionId, name, email });

    reply.cookie("sessionId", sessionId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 dias
    });

    return reply.status(201).send({ user: { id, name, email } });
  });
}
