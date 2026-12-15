import { expect, test } from "bun:test"

import { absorb } from "./cookies"

// Django's login response: two cookies comma-joined, each with an `expires=` date that holds a comma.
test("absorb reads both cookies and drops a deleted one", () => {
  const login =
    "csrftoken=abc; expires=Tue, 14 Dec 2027 08:38:26 GMT; Max-Age=31449600; Path=/; SameSite=Lax; Secure, " +
    "sessionid=xyz; expires=Tue, 29 Dec 2026 08:38:26 GMT; HttpOnly; Max-Age=1209600; Path=/; SameSite=Lax; Secure"
  const jar = absorb({}, login)
  expect(Object.keys(jar).sort()).toEqual(["csrftoken", "sessionid"])
  expect(jar.sessionid.value).toBe("xyz")
  expect(jar.csrftoken.expires! - Date.now()).toBeGreaterThan(31449000 * 1000)
  const out = absorb(jar, 'sessionid=""; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/')
  expect(Object.keys(out)).toEqual(["csrftoken"])
})
