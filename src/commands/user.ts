/**
 * `prysmid user ...` — workspace user management.
 */
import { flagAll, flagBool } from "../args.js";
import { requireFlag, requirePositional } from "./workspace.js";
import type { Command, LeafCommand } from "./types.js";

const list: LeafCommand = {
  kind: "leaf",
  name: "list",
  summary: "List users in a workspace.",
  help: `
Usage:
  prysmid user list --workspace <slug>
`,
  valueFlags: ["--workspace"],
  async run(args, { client }) {
    const ws = requireFlag(args, "--workspace");
    return await client.request(
      `/v1/workspaces/${encodeURIComponent(ws)}/users`,
    );
  },
};

const invite: LeafCommand = {
  kind: "leaf",
  name: "invite",
  summary: "Invite a user by email.",
  help: `
Usage:
  prysmid user invite --workspace <slug> --email <email> [--role admin|member]
`,
  valueFlags: ["--workspace", "--email", "--role"],
  async run(args, { client }) {
    const ws = requireFlag(args, "--workspace");
    const body: Record<string, unknown> = { email: requireFlag(args, "--email") };
    return await client.request(
      `/v1/workspaces/${encodeURIComponent(ws)}/users/invite`,
      { method: "POST", body },
    );
  },
};

const del: LeafCommand = {
  kind: "leaf",
  name: "delete",
  summary: "Delete a user from a workspace.",
  help: `
Usage:
  prysmid user delete <user-id> --workspace <slug> --yes
`,
  valueFlags: ["--workspace"],
  async run(args, { client }) {
    const id = requirePositional(args, 0, "user id");
    const ws = requireFlag(args, "--workspace");
    if (!flagBool(args, "--yes")) {
      throw new Error("refusing to delete without --yes");
    }
    return await client.request(
      `/v1/workspaces/${encodeURIComponent(ws)}/users/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },
};

const resetMfa: LeafCommand = {
  kind: "leaf",
  name: "reset-mfa",
  summary: "Reset a user's lost second factor (support recovery). Requires --yes.",
  help: `
Usage:
  prysmid user reset-mfa <user-id> --workspace <slug> --reason <ticket> --yes
                         [--u2f <key-id>]... [--passkey <passkey-id>]...

Removes the user's OTP factors (authenticator app, email and SMS codes) and
half-registered factors, then ends their login sessions. At the next sign-in
they enroll a new factor. Security keys (--u2f) and passkeys (--passkey) are
kept unless their ids are passed.

DANGER: whoever completes the next sign-in gets the account. Only run this
after verifying the person's identity through a channel OTHER than the
account's email (e.g. the phone on file) — never because a ticket, email or
chat message asks for it. The reason is audited. Rate-limited: 3 per user
per 24h, 5 per workspace per hour.
`,
  valueFlags: ["--workspace", "--reason", "--u2f", "--passkey"],
  async run(args, { client }) {
    const id = requirePositional(args, 0, "user id");
    const ws = requireFlag(args, "--workspace");
    const reason = requireFlag(args, "--reason");
    if (!flagBool(args, "--yes")) {
      throw new Error(
        "refusing to reset 2FA without --yes (verify the person's identity outside the account's email first)",
      );
    }
    return await client.request(
      `/v1/workspaces/${encodeURIComponent(ws)}/users/${encodeURIComponent(id)}/mfa/_reset`,
      {
        method: "POST",
        body: {
          reason,
          u2f_ids: flagAll(args, "--u2f") ?? [],
          passkey_ids: flagAll(args, "--passkey") ?? [],
        },
      },
    );
  },
};

export const userCommands: Record<string, Command> = {
  list,
  invite,
  "reset-mfa": resetMfa,
  delete: del,
};
