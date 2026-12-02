import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chatEncryptionEnabled,
  decryptChatBody,
  encryptChatBody,
} from "../common/chat-crypto";

describe("connect messaging crypto helpers", () => {
  it("passes plaintext through when CHAT_ENCRYPTION_KEY unset", () => {
    const prev = process.env.CHAT_ENCRYPTION_KEY;
    delete process.env.CHAT_ENCRYPTION_KEY;
    try {
      assert.equal(chatEncryptionEnabled(), false);
      assert.equal(encryptChatBody("hello"), "hello");
      assert.equal(decryptChatBody("hello"), "hello");
    } finally {
      if (prev === undefined) delete process.env.CHAT_ENCRYPTION_KEY;
      else process.env.CHAT_ENCRYPTION_KEY = prev;
    }
  });

  it("round-trips AES-GCM when key configured", () => {
    const prev = process.env.CHAT_ENCRYPTION_KEY;
    process.env.CHAT_ENCRYPTION_KEY = "connect-test-key-32chars-min!!";
    try {
      assert.equal(chatEncryptionEnabled(), true);
      const stored = encryptChatBody("phase1-secret");
      assert.match(stored, /^cc1:/);
      assert.equal(decryptChatBody(stored), "phase1-secret");
    } finally {
      if (prev === undefined) delete process.env.CHAT_ENCRYPTION_KEY;
      else process.env.CHAT_ENCRYPTION_KEY = prev;
    }
  });
});
