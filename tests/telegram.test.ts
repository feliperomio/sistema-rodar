import assert from "node:assert/strict";
import test from "node:test";
import { parseUsageMessage } from "../lib/telegram";

test("interpreta mensagem completa do Telegram", () => {
  const parsed = parseUsageMessage("Motorista: Joao\nPlaca: abc-1234\nKM final: 125.430\nDestino: Cliente Centro\nObs: sem ocorrencias");

  assert.equal(parsed.driverName, "Joao");
  assert.equal(parsed.plate, "ABC1234");
  assert.equal(parsed.finalKm, 125430);
  assert.equal(parsed.destination, "Cliente Centro");
  assert.equal(parsed.notes, "sem ocorrencias");
});

test("marca KM como invalido quando campo nao existe", () => {
  const parsed = parseUsageMessage("Placa: ABC1234\nDestino: Cliente Centro");

  assert.equal(parsed.plate, "ABC1234");
  assert.equal(Number.isNaN(parsed.finalKm), true);
});
