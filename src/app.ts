import cookie from "@fastify/cookie";
import fastify from "fastify";
import { z, ZodError } from "zod";
import { mealsRoutes } from "./routes/meals.js";
import { usersRoutes } from "./routes/users.js";

export const app = fastify();

app.setErrorHandler((error, _request, reply) => {
  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: "Validation error.",
      issues: z.flattenError(error).fieldErrors,
    });
  }

  const { statusCode = 500, message } = error as {
    statusCode?: number;
    message: string;
  };

  if (statusCode < 500) {
    return reply.status(statusCode).send({ error: message });
  }

  console.error(error);

  return reply.status(500).send({ error: "Internal server error." });
});

app.register(cookie);
app.register(usersRoutes, { prefix: "users" });
app.register(mealsRoutes, { prefix: "meals" });
