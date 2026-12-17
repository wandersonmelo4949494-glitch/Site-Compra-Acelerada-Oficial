import { expect, test } from "bun:test";
import { isVitrineLocation, ROTAS_VITRINE, VITRINE_WHATSAPP } from "../src/config/vitrine";
import { getVendorSlug } from "../src/utils/subdomain";

test("main domain root and admin show the showcase", () => {
  expect(isVitrineLocation("compraacelerada.com.br", "/")).toBe(true);
  expect(isVitrineLocation("compraacelerada.com.br", "/admin")).toBe(true);
  expect(isVitrineLocation("www.compraacelerada.com.br", "/admin/")).toBe(true);
});
test("www main domain root shows the showcase", () => {
  expect(isVitrineLocation("www.compraacelerada.com.br", "/")).toBe(true);
});
test("admin local subdomain shows the showcase on root and admin with port 8080", () => {
  for (const address of [
    "http://localhost:8080/",
    "http://localhost:8080/admin",
    "http://admin.localhost:8080/",
    "http://admin.localhost:8080/admin",
  ]) {
    const url = new URL(address);
    expect(isVitrineLocation(url.hostname, url.pathname)).toBe(true);
  }
  expect(isVitrineLocation("joao.localhost", "/")).toBe(false);
  expect(isVitrineLocation("maria.localhost", "/admin")).toBe(false);
});
test("the production www redirect and DNS final dot keep root and admin on the showcase", () => {
  expect(isVitrineLocation("www.compraacelerada.com.br", "/admin")).toBe(true);
  expect(isVitrineLocation("COMPRAACELERADA.COM.BR.", "/admin")).toBe(true);
  expect(isVitrineLocation("WWW.COMPRAACELERADA.COM.BR.", "/")).toBe(true);
  expect(isVitrineLocation("joao.compraacelerada.com.br.", "/admin")).toBe(false);
});
test("future showcase paths are enabled only on main and preview hosts", () => {
  expect(ROTAS_VITRINE).toEqual(["/admin", "/modelo", "/teste"]);
  for (const path of ["/modelo", "/teste"]) {
    for (const host of ["compraacelerada.com.br", "www.compraacelerada.com.br"]) {
      expect(isVitrineLocation(host, path)).toBe(true);
    }
    expect(isVitrineLocation("joao.compraacelerada.com.br", path)).toBe(false);
    expect(isVitrineLocation("maria.compraacelerada.com.br", path)).toBe(false);
    expect(isVitrineLocation("other.com.br", path)).toBe(false);
  }
});
test("current preview hosts show the showcase without loading catalog configuration", () => {
  for (const host of [
    "80c0d6cf-a1b4-4747-ae00-0b7fac32b8c1.lovableproject.com",
    "id-preview--50e5e7b8-d404-44a9-8636-22a6e690db6b.lovable.app",
    "50e5e7b8-d404-44a9-8636-22a6e690db6b.lovableproject.com",
  ]) {
    for (const path of ["/", "/admin", "/modelo", "/teste"]) {
      expect(isVitrineLocation(host, path)).toBe(true);
    }
  }
  expect(isVitrineLocation("unlisted.lovableproject.com", "/")).toBe(false);
});
test("seller identification remains unchanged even on showcase paths", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  try {
    for (const seller of ["joao", "maria", "outro-vendedor"]) {
      for (const path of ["/", "/admin", "/modelo", "/teste"]) {
        const hostname = `${seller}.compraacelerada.com.br`;
        Object.defineProperty(globalThis, "window", {
          configurable: true,
          value: { location: { hostname, pathname: path } },
        });
        expect(isVitrineLocation(hostname, path)).toBe(false);
        expect(getVendorSlug()).toBe(seller);
      }
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
test("vendor subdomains keep their catalogs including root and admin", () => {
  for (const host of ["joao.compraacelerada.com.br", "maria.compraacelerada.com.br"]) {
    expect(isVitrineLocation(host, "/")).toBe(false);
    expect(isVitrineLocation(host, "/admin")).toBe(false);
  }
});
test("existing vendor and reserved paths stay outside showcase", () => {
  for (const path of ["/joao", "/maria", "/login", "/checkout", "/api/og", "/admin/moto"]) {
    expect(isVitrineLocation("compraacelerada.com.br", path)).toBe(false);
  }
  expect(isVitrineLocation("other.com.br", "/admin")).toBe(false);
});
test("adding one path to the list enables it only on the main domain", () => {
  ROTAS_VITRINE.push("/nova-vitrine");
  try {
    expect(isVitrineLocation("compraacelerada.com.br", "/nova-vitrine")).toBe(true);
    expect(isVitrineLocation("joao.compraacelerada.com.br", "/nova-vitrine")).toBe(false);
  } finally { ROTAS_VITRINE.pop(); }
});
test("commercial WhatsApp uses existing number and exact requested message", () => {
  const url = new URL(VITRINE_WHATSAPP);
  expect(url.pathname).toBe("/5594991894540");
  expect(url.searchParams.get("text")).toBe("Olá! Quero adquirir meu site Compra Acelerada. Como faço para contratar?");
});
test("local network addresses and this project's preview show the showcase on /admin", () => {
  for (const host of ["192.168.0.10", "10.0.0.5", "172.20.1.2", "127.0.0.1", "localhost",
    "id-preview--9c6481fc-ff68-4ff9-bb9d-2fb2556f6c7d.lovable.app",
    "id-preview--50e5e7b8-d404-44a9-8636-22a6e690db6b.lovable.app"]) {
    expect(isVitrineLocation(host, "/admin")).toBe(true);
    expect(isVitrineLocation(host, "/")).toBe(true);
  }
  expect(isVitrineLocation("8.8.8.8", "/admin")).toBe(false);
  expect(isVitrineLocation("joao.localhost", "/admin")).toBe(false);
  expect(isVitrineLocation("192.168.0.10.compraacelerada.com.br", "/admin")).toBe(false);
  expect(isVitrineLocation("192.168.0.10", "/joao")).toBe(false);
});