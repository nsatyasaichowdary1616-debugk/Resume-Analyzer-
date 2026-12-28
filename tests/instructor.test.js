import test from "node:test";
import assert from "node:assert/strict";
import { instructor } from "../instructor.js";
const getTicket = (a) => a.launch("http://localhost/").split("launch=")[1];
test("instructor launch is single-use and revocable", () => {
  const access = instructor(true);
  const ticket = getTicket(access);
  assert.equal(access.exchange({ ticket: "fake" }), null);
  const session = access.exchange({ ticket });
  assert.ok(session);
  assert.equal(access.exchange({ ticket }), null);
  assert.ok(access.authorized(session));
  assert.equal(access.exchange({ session }), session);
  access.lock(session);
  assert.equal(access.exchange({ session }), null);
});
test("expired and disabled launches do not grant access", () => {
  let now = 0;
  const access = instructor(true, () => now);
  const ticket = getTicket(access);
  now = 120001;
  assert.equal(access.exchange({ ticket }), null);
  assert.equal(instructor(false).exchange({ ticket: null }), null);
});
