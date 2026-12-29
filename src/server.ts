import { app } from "./app.js";
import { env } from "./env/index.js";

const address = await app.listen({ port: env.PORT });

console.log(`Servidor rodando em ${address}`);
