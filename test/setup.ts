import { afterAll, beforeAll, beforeEach } from "vitest";
import { app } from "../src/app.js";
import { knex } from "../src/database.js";

export function setupApp() {
  beforeAll(async () => {
    await knex.migrate.latest();
    await app.ready();
  });

  beforeEach(async () => {
    await knex("meals").delete();
    await knex("users").delete();
  });

  afterAll(async () => {
    await app.close();
    await knex.destroy();
  });
}

export async function createUser(email = "john@example.com") {
  const response = await app.inject({
    method: "POST",
    url: "/users",
    payload: { name: "John", email },
  });

  return { sessionId: response.cookies[0]!.value };
}
