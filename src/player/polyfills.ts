const runtime = globalThis as unknown as Record<string, any>;

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

if (typeof runtime.btoa !== "function") {
  runtime.btoa = (input: string) => {
    let output = "";
    for (let index = 0; index < input.length; index += 3) {
      const first = input.charCodeAt(index) & 0xff;
      const second =
        index + 1 < input.length ? input.charCodeAt(index + 1) & 0xff : NaN;
      const third =
        index + 2 < input.length ? input.charCodeAt(index + 2) & 0xff : NaN;
      const triplet = (first << 16) | ((second || 0) << 8) | (third || 0);
      output += BASE64_ALPHABET[(triplet >> 18) & 63];
      output += BASE64_ALPHABET[(triplet >> 12) & 63];
      output += Number.isNaN(second)
        ? "="
        : BASE64_ALPHABET[(triplet >> 6) & 63];
      output += Number.isNaN(third) ? "=" : BASE64_ALPHABET[triplet & 63];
    }
    return output;
  };
}

if (typeof runtime.atob !== "function") {
  runtime.atob = (input: string) => {
    const clean = input.replace(/[^A-Za-z0-9+/]/g, "");
    let output = "";
    for (let index = 0; index < clean.length; index += 4) {
      const a = BASE64_ALPHABET.indexOf(clean[index] ?? "A");
      const b = BASE64_ALPHABET.indexOf(clean[index + 1] ?? "A");
      const c = BASE64_ALPHABET.indexOf(clean[index + 2] ?? "A");
      const d = BASE64_ALPHABET.indexOf(clean[index + 3] ?? "A");
      const triplet = (a << 18) | (b << 12) | (c << 6) | d;
      output += String.fromCharCode((triplet >> 16) & 0xff);
      if (clean[index + 2] !== undefined && clean[index + 2] !== "=") {
        output += String.fromCharCode((triplet >> 8) & 0xff);
      }
      if (clean[index + 3] !== undefined && clean[index + 3] !== "=") {
        output += String.fromCharCode(triplet & 0xff);
      }
    }
    return output;
  };
}

if (typeof runtime.TextEncoder === "undefined") {
  runtime.TextEncoder = class {
    encode(input = "") {
      const bytes: number[] = [];
      for (let index = 0; index < input.length; index += 1) {
        let code = input.charCodeAt(index);
        if (code >= 0xd800 && code <= 0xdbff && index + 1 < input.length) {
          const low = input.charCodeAt(index + 1);
          if (low >= 0xdc00 && low <= 0xdfff) {
            code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
            index += 1;
          }
        }
        if (code < 0x80) {
          bytes.push(code);
        } else if (code < 0x800) {
          bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
        } else if (code < 0x10000) {
          bytes.push(
            0xe0 | (code >> 12),
            0x80 | ((code >> 6) & 0x3f),
            0x80 | (code & 0x3f),
          );
        } else {
          bytes.push(
            0xf0 | (code >> 18),
            0x80 | ((code >> 12) & 0x3f),
            0x80 | ((code >> 6) & 0x3f),
            0x80 | (code & 0x3f),
          );
        }
      }
      return new Uint8Array(bytes);
    }
  };
}

if (typeof runtime.TextDecoder === "undefined") {
  runtime.TextDecoder = class {
    decode(input?: Uint8Array | ArrayBuffer) {
      if (!input) return "";
      const bytes =
        input instanceof Uint8Array ? input : new Uint8Array(input);
      const escaped = Array.from(
        bytes,
        (byte) => `%${byte.toString(16).padStart(2, "0")}`,
      ).join("");
      try {
        return decodeURIComponent(escaped);
      } catch {
        return String.fromCharCode(...bytes);
      }
    }
  };
}

if (!runtime.crypto || typeof runtime.crypto.getRandomValues !== "function") {
  const hadCrypto = Boolean(runtime.crypto);
  const target = runtime.crypto ?? {};
  target.getRandomValues = <T extends ArrayBufferView>(array: T) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
    return array;
  };
  if (typeof target.randomUUID !== "function") {
    target.randomUUID = () => {
      const bytes: Uint8Array = target.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    };
  }
  if (!hadCrypto) {
    Object.defineProperty(runtime, "crypto", {
      value: target,
      configurable: true,
      writable: true,
    });
  }
} else if (typeof runtime.crypto.randomUUID !== "function") {
  runtime.crypto.randomUUID = () => {
    const bytes: Uint8Array = runtime.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}
