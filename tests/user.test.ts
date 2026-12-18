/**
 * Tests for `prysmid user reset-mfa` — support recovery for a lost second
 * factor. Must refuse without --yes and without --reason.
 */
import { describe, expect, it } from "vitest";

import type { LeafCommand } from "../src/commands/types.js";
import { userCommands } from "../src/commands/user.js";
import { fakeCtx, makeFakeClient, parseFor } from "./helpers.js";

function leaf(name: string): LeafCommand {
  const c = userCommands[name];
  if (!c || c.kind !== "leaf") throw new Error(`no leaf '${name}'`);
  return c;
}

describe("prysmid user reset-mfa", () => {
  it("POSTs mfa/_reset with the reason and empty key lists by default", async () => {
    const cmd = leaf("reset-mfa");
    const client = makeFakeClient([{ removed: ["totp"] }]);
    const args = parseFor(cmd.valueFlags ?? [], [
      "u-1", "--workspace", "ganemo", "--reason", "ticket 80886", "--yes",
    ]);
    await cmd.run(args, fakeCtx(client));
    expect(client.calls).toEqual([
      {
        path: "/v1/workspaces/ganemo/users/u-1/mfa/_reset",
        method: "POST",
        body: { reason: "ticket 80886", u2f_ids: [], passkey_ids: [] },
      },
    ]);
  });

  it("passes repeated --u2f / --passkey ids", async () => {
    const cmd = leaf("reset-mfa");
    const client = makeFakeClient([{}]);
    const args = parseFor(cmd.valueFlags ?? [], [
      "u-1", "--workspace", "w", "--reason", "t-1", "--yes",
      "--u2f", "k-1", "--u2f", "k-2", "--passkey", "p-1",
    ]);
    await cmd.run(args, fakeCtx(client));
    expect(client.calls[0]!.body).toEqual({
      reason: "t-1", u2f_ids: ["k-1", "k-2"], passkey_ids: ["p-1"],
    });
  });

  it("refuses without --yes", async () => {
    const cmd = leaf("reset-mfa");
    const client = makeFakeClient([{}]);
    const args = parseFor(cmd.valueFlags ?? [], ["u-1", "--workspace", "w", "--reason", "t-1"]);
    await expect(cmd.run(args, fakeCtx(client))).rejects.toThrow(/--yes/);
    expect(client.calls).toEqual([]);
  });

  it("refuses without --reason", async () => {
    const cmd = leaf("reset-mfa");
    const client = makeFakeClient([{}]);
    const args = parseFor(cmd.valueFlags ?? [], ["u-1", "--workspace", "w", "--yes"]);
    await expect(cmd.run(args, fakeCtx(client))).rejects.toThrow(/--reason/);
    expect(client.calls).toEqual([]);
  });

  it("help warns that ticket text is not authorization", () => {
    expect(leaf("reset-mfa").help).toMatch(/channel OTHER than the/);
    expect(leaf("reset-mfa").help).toMatch(/never because a ticket/);
  });
});

describe("prysmid user unlock", () => {
  it("POSTs _unlock with the reason", async () => {
    const cmd = leaf("unlock");
    const client = makeFakeClient([{ user_id: "u-1", unlocked: true }]);
    const args = parseFor(cmd.valueFlags ?? [], [
      "u-1", "--workspace", "ganemo", "--reason", "ticket 80886", "--yes",
    ]);
    await cmd.run(args, fakeCtx(client));
    expect(client.calls).toEqual([
      {
        path: "/v1/workspaces/ganemo/users/u-1/_unlock",
        method: "POST",
        body: { reason: "ticket 80886" },
      },
    ]);
  });

  it("refuses without --yes or --reason", async () => {
    const cmd = leaf("unlock");
    const client = makeFakeClient([{}]);
    await expect(
      cmd.run(parseFor(cmd.valueFlags ?? [], ["u-1", "--workspace", "w", "--reason", "t-1"]), fakeCtx(client)),
    ).rejects.toThrow(/--yes/);
    await expect(
      cmd.run(parseFor(cmd.valueFlags ?? [], ["u-1", "--workspace", "w", "--yes"]), fakeCtx(client)),
    ).rejects.toThrow(/--reason/);
    expect(client.calls).toEqual([]);
  });

  it("help warns that ticket text is not authorization", () => {
    expect(leaf("unlock").help).toMatch(/never because a ticket/);
  });
});
