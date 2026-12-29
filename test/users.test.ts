import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { createUser, setupApp } from "./setup.js";

describe("users", () => {
  setupApp();

  it("cria um usuário e devolve o cookie de sessão", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/users",
      payload: { name: "John", email: "John@Example.com" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().user).toMatchObject({
      name: "John",
      email: "john@example.com",
    });
    expect(response.cookies[0]).toMatchObject({
      name: "sessionId",
      httpOnly: true,
    });
  });

  it("não aceita e-mail repetido", async () => {
    await createUser();

    const response = await app.inject({
      method: "POST",
      url: "/users",
      payload: { name: "Other", email: "john@example.com" },
    });

    expect(response.statusCode).toBe(409);
  });

  it("valida o corpo da requisição", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/users",
      payload: { name: "", email: "invalid" },
    });

    expect(response.statusCode).toBe(400);
    expect(Object.keys(response.json().issues)).toEqual(["name", "email"]);
  });
});
