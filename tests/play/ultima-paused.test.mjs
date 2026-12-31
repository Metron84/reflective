import test from "node:test";
import assert from "node:assert/strict";
import { ultimaPausedAction } from "../../lib/ultima/paused.js";

const APEX = "thereflectivefootball.com";
const ULTIMA = "ultima.thereflectivefootball.com";

test("Ultima API and cron calls are gone on every host", () => {
  for (const host of [APEX, ULTIMA, "reflective-abc.vercel.app"]) {
    for (const path of ["/api/ultima/sync/auto", "/api/cron/ultima/player-pool"]) {
      assert.deepEqual(ultimaPausedAction(host, path), { type: "gone" });
    }
  }
});

test("Ultima pages show the paused page", () => {
  for (const path of ["/ultima", "/ultima/squad"]) {
    assert.deepEqual(ultimaPausedAction(APEX, path), { type: "rewrite", to: "/ultima-paused" });
  }
  for (const path of ["/", "/squad", "/ultima/draft"]) {
    assert.deepEqual(ultimaPausedAction(ULTIMA, path), { type: "redirect", to: `https://${APEX}/ultima` });
  }
});

test("everything else is untouched", () => {
  for (const path of ["/", "/games", "/ultima-paused", "/ultimate", "/api/cron/refresh-channel-stats", "/api/play/score"]) {
    assert.equal(ultimaPausedAction(APEX, path), null, path);
  }
  assert.equal(ultimaPausedAction("play.thereflectivefootball.com", "/"), null);
  assert.equal(ultimaPausedAction(ULTIMA, "/sw.js"), null);
});
