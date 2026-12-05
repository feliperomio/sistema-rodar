import assert from "node:assert/strict";
import test from "node:test";
import { usageSchema, vehicleSchema } from "../lib/validations";

test("normaliza placa no cadastro de veiculo", () => {
  const parsed = vehicleSchema.parse({
    plate: "abc-1d23",
    brand: "Fiat",
    model: "Strada",
    year: 2022,
    status: "ATIVO"
  });

  assert.equal(parsed.plate, "ABC1D23");
});

test("bloqueia uso com KM final menor que inicial", () => {
  const result = usageSchema.safeParse({
    vehicleId: "vehicle",
    driverId: "driver",
    date: new Date(),
    initialKm: 200,
    finalKm: 100,
    destination: "Cliente"
  });

  assert.equal(result.success, false);
});
