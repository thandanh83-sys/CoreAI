import test from "node:test";
import assert from "node:assert/strict";
import { EventBus } from "../index.js";

test("publishes events and supports unsubscribe", () => {
  const bus = new EventBus();
  const received = [];
  const off = bus.subscribe("coins.changed", value => received.push(value));
  assert.equal(bus.publish("coins.changed", 5).delivered, 1);
  assert.equal(off(), true);
  assert.equal(off(), false);
  bus.publish("coins.changed", 8);
  assert.deepEqual(received, [5]);
});

test("once listeners fire once and listener errors are isolated", () => {
  const bus = new EventBus();
  let calls = 0;
  bus.once("wave", () => { calls += 1; });
  bus.subscribe("wave", () => { throw new Error("listener failed"); });
  const report = bus.publish("wave");
  bus.publish("wave");
  assert.equal(calls, 1);
  assert.equal(report.errors.length, 1);
});

test("clear removes listeners and invalid names are rejected", () => {
  const bus = new EventBus();
  bus.subscribe("x", () => {});
  assert.equal(bus.clear("x"), 1);
  assert.equal(bus.listenerCount("x"), 0);
  assert.throws(() => bus.subscribe("", () => {}), /event name/);
});
