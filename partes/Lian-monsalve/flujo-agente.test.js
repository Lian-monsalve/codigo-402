import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validarConfigAgente } from "./flujo-agente.js";
import { verificar } from "../../verificar.js";

const hashes = readFileSync("README.md", "utf8").match(/[0-9a-f]{64}/g);
const HASH = hashes[hashes.length - 1];
const MI_PUBLICA = process.env.MI_PUBLICA;

test("validarConfigAgente acepta un pago dentro del tope con MI_PUBLICA válida", () => {
  const r = validarConfigAgente({ tope: 0.02, monto: 0.01, destino: MI_PUBLICA });
  assert.equal(r.ok, true, r.motivos.join("; "));
});

test("validarConfigAgente rechaza un pago que excede el tope", () => {
  const r = validarConfigAgente({ tope: 0.02, monto: 0.05, destino: MI_PUBLICA });
  assert.equal(r.ok, false);
  assert.match(r.motivos.join(), /tope|excede/);
});

test("validarConfigAgente rechaza un destinatario inválido", () => {
  const r = validarConfigAgente({ tope: 0.02, monto: 0.01, destino: "DESTINO_INVALIDO" });
  assert.equal(r.ok, false);
  assert.match(r.motivos.join(), /destino|clave pública/);
});

test("verificación on-chain mediante verificar() del hash más reciente en README.md", async () => {
  const r = await verificar(HASH, { destino: MI_PUBLICA, monto: "0.01" });
  assert.equal(r.ok, true, r.motivos.join("; "));
});
