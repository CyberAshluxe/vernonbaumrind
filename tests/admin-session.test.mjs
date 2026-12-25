import {test} from "node:test";
import assert from "node:assert/strict";
import {authConfigured,equalPassword,newSession,validateSession,owner} from "../lib/admin-session.mjs";
test("admin authentication fails closed without credentials",()=>{
  delete process.env.ADMIN_PASSWORD; delete process.env.ADMIN_SESSION_SECRET;
  assert.equal(authConfigured(),false);assert.equal(validateSession("123.x.x"),false);assert.equal(owner(new Request("http://localhost",{headers:{"oai-authenticated-user-id":"spoof"}})),false);
});
test("passwords and signed sessions validate; tampering and expiry fail",()=>{
  process.env.ADMIN_PASSWORD="test-only-long-password";process.env.ADMIN_SESSION_SECRET="test-only-session-secret-not-for-production";
  assert.equal(equalPassword("incorrect"),false);assert.equal(equalPassword(process.env.ADMIN_PASSWORD),true);
  const token=newSession(1000000);
  assert.equal(validateSession(token,1000000),true);
  assert.equal(validateSession(token+"tampered",1000000),false);
  assert.equal(validateSession(token,1000000+28800000),false);
  process.env.ADMIN_PASSWORD="changed-test-password";assert.equal(validateSession(token,1000000),false);
});
