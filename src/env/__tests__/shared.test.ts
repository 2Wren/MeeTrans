import { describe, expect, it } from "vitest"
import { z } from "zod"
import {
  createExtensionClientEnvSchema,
  LOCAL_EXTENSION_ENV_DEFAULTS,
  PRODUCTION_EXTENSION_ENV_DEFAULTS,
  resolveExtensionEnv,
} from "../shared"

function parseResolvedExtensionEnv(
  rawEnv: Record<string, string | boolean | undefined>,
  isProd = false,
  skipRequiredProductionEnv = false,
) {
  return z
    .object(createExtensionClientEnvSchema(isProd, skipRequiredProductionEnv))
    .parse(resolveExtensionEnv(rawEnv))
}

describe("extension env resolution", () => {
  it("uses production defaults when local packages are disabled", () => {
    expect(resolveExtensionEnv({})).toEqual(PRODUCTION_EXTENSION_ENV_DEFAULTS)
    expect(
      resolveExtensionEnv({
        WXT_USE_LOCAL_PACKAGES: "false",
      }),
    ).toMatchObject({
      ...PRODUCTION_EXTENSION_ENV_DEFAULTS,
      WXT_USE_LOCAL_PACKAGES: "false",
    })
  })

  it("uses localhost defaults when local packages are enabled", () => {
    expect(
      resolveExtensionEnv({
        WXT_USE_LOCAL_PACKAGES: "true",
      }),
    ).toMatchObject({
      ...LOCAL_EXTENSION_ENV_DEFAULTS,
      WXT_USE_LOCAL_PACKAGES: "true",
    })
  })

  it("lets explicit env vars override the selected defaults", () => {
    expect(
      resolveExtensionEnv({
        WXT_USE_LOCAL_PACKAGES: "true",
        WXT_API_URL: "https://preview-api.readfrog.app",
        WXT_AUTH_COOKIE_DOMAINS: "preview.readfrog.app",
      }),
    ).toMatchObject({
      ...LOCAL_EXTENSION_ENV_DEFAULTS,
      WXT_USE_LOCAL_PACKAGES: "true",
      WXT_API_URL: "https://preview-api.readfrog.app",
      WXT_AUTH_COOKIE_DOMAINS: "preview.readfrog.app",
    })
  })

  it("passes through unrelated env vars untouched", () => {
    expect(
      resolveExtensionEnv({
        WXT_POSTHOG_API_KEY: "phc_test",
        WXT_POSTHOG_TEST_UUID: "00000000-0000-0000-0000-000000000001",
      }),
    ).toMatchObject({
      ...PRODUCTION_EXTENSION_ENV_DEFAULTS,
      WXT_POSTHOG_API_KEY: "phc_test",
      WXT_POSTHOG_TEST_UUID: "00000000-0000-0000-0000-000000000001",
    })
  })
})

describe("extension env parsing", () => {
  it("builds production settings without OAuth or analytics credentials", () => {
    expect(parseResolvedExtensionEnv({}, true)).toMatchObject({
      WXT_WEBSITE_URL: PRODUCTION_EXTENSION_ENV_DEFAULTS.WXT_WEBSITE_URL,
    })
  })
  it("rejects urls with trailing slashes", () => {
    expect(() =>
      parseResolvedExtensionEnv({
        WXT_WEBSITE_URL: "https://example.test/",
      }),
    ).toThrowError("must not end with a trailing slash")
  })

  it("parses WXT_USE_LOCAL_PACKAGES strictly with zod stringbool", () => {
    expect(
      resolveExtensionEnv({
        WXT_USE_LOCAL_PACKAGES: true,
      }),
    ).toMatchObject({
      ...LOCAL_EXTENSION_ENV_DEFAULTS,
      WXT_USE_LOCAL_PACKAGES: true,
    })

    expect(() =>
      resolveExtensionEnv({
        WXT_USE_LOCAL_PACKAGES: "yes",
      }),
    ).toThrowError(/Invalid/)
  })
})
