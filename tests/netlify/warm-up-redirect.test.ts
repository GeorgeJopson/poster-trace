import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import redirect from "../../netlify/functions/redirect.mjs";
import warmUpRedirect from "../../netlify/functions/warm-up-redirect.mjs";

const SITE = "https://postertrace.example";

/** Stands in for the network: each ping the function sends. */
const ping = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("URL", SITE);
  ping.mockReset();
  vi.stubGlobal("fetch", ping);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("warming up the scan redirect", () => {
  it("pings the site's redirect with a request it answers as a warm-up", async () => {
    // The ping goes to the real redirect, so the two can't drift apart.
    ping.mockImplementationOnce(async (input, init) =>
      redirect(new Request(input, init), {
        params: { posterId: "warm-up" },
        waitUntil: () => {
          throw new Error("A warm-up ping leaves no work running");
        },
      }),
    );

    await warmUpRedirect();

    expect(ping).toHaveBeenCalledTimes(1);
    expect(String(ping.mock.calls[0][0])).toBe(`${SITE}/redirect/warm-up`);
  });

  it("fails if the redirect doesn't answer with a 204", async () => {
    ping.mockResolvedValue(new Response(null, { status: 503 }));

    await expect(warmUpRedirect()).rejects.toThrow(
      "The redirect's warm-up ping returned 503",
    );
  });

  it("fails without pinging if the site's URL isn't set", async () => {
    vi.stubEnv("URL", "");

    await expect(warmUpRedirect()).rejects.toThrow("URL isn't set");
    expect(ping).not.toHaveBeenCalled();
  });
});
