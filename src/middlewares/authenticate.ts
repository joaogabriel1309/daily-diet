import type { FastifyReply, FastifyRequest } from "fastify";
import { knex } from "../database.js";

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { sessionId } = request.cookies;

  const user = sessionId
    ? await knex("users").where("session_id", sessionId).first("id")
    : undefined;

  if (!user) {
    return reply.status(401).send({ error: "Unauthorized." });
  }

  request.userId = user.id;
}
