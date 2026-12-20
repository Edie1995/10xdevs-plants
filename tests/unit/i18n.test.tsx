import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import LanguageSwitcher from "../../src/components/i18n/LanguageSwitcher";
import LoginForm from "../../src/components/auth/LoginForm";
import { apiGet } from "../../src/lib/api/api-client";
import {
  DEFAULT_LOCALE,
  dictionaries,
  getTranslator,
  parseLocale,
  translatePlural,
  type MessageKey,
} from "../../src/lib/i18n";
import { createZodErrorMap } from "../../src/lib/i18n/zod";
import { POST as login } from "../../src/pages/api/auth/login";
import { z } from "zod";

const keys = Object.keys(dictionaries.pl) as MessageKey[];
const placeholders = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.lang = "";
  document.cookie = "lang=; Max-Age=0; Path=/";
});

describe("dictionaries", () => {
  it("contain the same keys for every language", () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual([...keys].sort());
  });

  it("have no empty texts and keep the same placeholders", () => {
    for (const key of keys) {
      expect(dictionaries.pl[key].trim(), key).not.toBe("");
      expect(dictionaries.en[key].trim(), key).not.toBe("");
      expect(placeholders(dictionaries.en[key]), key).toEqual(placeholders(dictionaries.pl[key]));
    }
  });
});

describe("translation helpers", () => {
  it("uses Polish by default and for unknown values", () => {
    expect(DEFAULT_LOCALE).toBe("pl");
    expect(parseLocale(undefined)).toBe("pl");
    expect(parseLocale("de")).toBe("pl");
    expect(parseLocale("en")).toBe("en");
  });

  it("interpolates parameters", () => {
    expect(getTranslator("en")("common.pageOf", { page: 2, total: 5 })).toBe("Page 2 of 5");
    expect(getTranslator("pl")("common.pageOf", { page: 2, total: 5 })).toBe("Strona 2 z 5");
  });

  it.each([
    [1, "1 roślina", "1 plant"],
    [2, "2 rośliny", "2 plants"],
    [5, "5 roślin", "5 plants"],
    [22, "22 rośliny", "22 plants"],
  ])("pluralizes %i", (count, polish, english) => {
    expect(translatePlural("pl", "plants.count", count)).toBe(polish);
    expect(translatePlural("en", "plants.count", count)).toBe(english);
  });

  it("localizes validation issues", () => {
    const result = z
      .string()
      .max(3)
      .safeParse("abcd", { errorMap: createZodErrorMap(getTranslator("en")) });

    expect(result.error?.issues[0].message).toBe("Maximum 3 characters.");
  });
});

describe("LanguageSwitcher", () => {
  it("lists PL and EN and stores the selected language", () => {
    const onLocaleChange = vi.fn();
    render(<LanguageSwitcher locale="pl" onLocaleChange={onLocaleChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Wybierz język (PL)" }));
    const options = screen.getAllByRole("menuitemradio");
    expect(options.map((option) => option.textContent)).toEqual(["PL", "EN"]);
    expect(options[0].getAttribute("aria-checked")).toBe("true");

    fireEvent.click(options[1]);

    expect(document.cookie).toContain("lang=en");
    expect(onLocaleChange).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes on Escape without changing the language", () => {
    const onLocaleChange = vi.fn();
    render(<LanguageSwitcher locale="pl" onLocaleChange={onLocaleChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Wybierz język (PL)" }));
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onLocaleChange).not.toHaveBeenCalled();
  });
});

describe("localized views", () => {
  it("renders a form in Polish by default", () => {
    render(<LoginForm />);

    expect(screen.getByRole("button", { name: "Zaloguj się" })).toBeTruthy();
    expect(screen.getByLabelText("Hasło")).toBeTruthy();
  });

  it("renders a form and its validation in English", () => {
    render(<LoginForm locale="en" />);

    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText("Enter your e-mail address.")).toBeTruthy();
    expect(screen.getByText("Enter your password.")).toBeTruthy();
  });
});

describe("localized errors", () => {
  it("uses the document language for client fallback messages", async () => {
    document.documentElement.lang = "en";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 500 })));

    const result = await apiGet("/api/plants");

    expect(result.error?.message).toBe("Unexpected error.");
  });

  it.each([
    ["en", "Invalid e-mail or password."],
    [undefined, "Nieprawidłowy e-mail lub hasło."],
  ])("returns API messages for locale %s", async (locale, message) => {
    const response = await login({
      request: new Request("http://localhost/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "a@example.com", password: "secret" }),
      }),
      locals: {
        locale,
        supabase: { auth: { signInWithPassword: async () => ({ data: {}, error: { status: 400 } }) } },
      },
    } as never);

    expect((await response.json()).error.message).toBe(message);
  });
});
