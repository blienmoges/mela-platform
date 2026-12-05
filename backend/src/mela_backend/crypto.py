"""Cryptography for Mela.

Design goals (survivor-controlled data):
* The survivor's private access token is never stored. The server keeps only an HMAC of it.
* The case content is encrypted with a key derived from that token, so a database leak,
  or a curious operator, cannot read a survivor's account without her token.
* When she consents to share with an institution, only the fields she picked are
  sealed to that institution's public key (X25519 sealed box). Only the institution can open it.
"""

import base64
import hashlib
import hmac
import json
import secrets

from nacl import pwhash, secret, utils
from nacl.public import PrivateKey, PublicKey, SealedBox

from .config import settings

# Crockford base32 without look-alike characters, easy to read aloud or copy by hand.
_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"


def new_access_token() -> str:
    """~99 bits of entropy, formatted MELA-XXXX-XXXX-XXXX-XXXX."""
    chars = "".join(secrets.choice(_ALPHABET) for _ in range(20))
    return "MELA-" + "-".join(chars[i : i + 4] for i in range(0, 20, 4))


def normalize_token(token: str) -> str:
    t = token.strip().upper().replace(" ", "").replace("-", "")
    if t.startswith("MELA"):
        t = t[4:]
    return t


def token_hash(token: str) -> str:
    return hmac.new(settings.pepper, normalize_token(token).encode(), hashlib.sha256).hexdigest()


def phrase_hash(phrase: str) -> str:
    """Hash for duress phrases / USSD PINs (namespaced so it can't collide with tokens)."""
    norm = " ".join(phrase.strip().lower().split())
    return hmac.new(settings.pepper, b"phrase:" + norm.encode(), hashlib.sha256).hexdigest()


def new_short_code() -> str:
    """6-digit referral code for feature phones (USSD). Paired with a PIN, never used alone."""
    return f"{secrets.randbelow(900000) + 100000}"


def new_pin() -> str:
    return f"{secrets.randbelow(9000) + 1000}"


def new_salt() -> bytes:
    return utils.random(pwhash.argon2id.SALTBYTES)


def derive_case_key(token: str, salt: bytes) -> bytes:
    """Argon2id key derivation: slow by design so a leaked DB can't be brute-forced cheaply."""
    return pwhash.argon2id.kdf(
        secret.SecretBox.KEY_SIZE,
        normalize_token(token).encode(),
        salt,
        opslimit=pwhash.argon2id.OPSLIMIT_INTERACTIVE,
        memlimit=pwhash.argon2id.MEMLIMIT_INTERACTIVE,
    )


def encrypt_json(key: bytes, data: dict) -> bytes:
    return secret.SecretBox(key).encrypt(json.dumps(data, ensure_ascii=False).encode())


def decrypt_json(key: bytes, blob: bytes) -> dict:
    return json.loads(secret.SecretBox(key).decrypt(blob).decode())


def encrypt_bytes(key: bytes, data: bytes) -> bytes:
    return secret.SecretBox(key).encrypt(data)


def decrypt_bytes(key: bytes, blob: bytes) -> bytes:
    return secret.SecretBox(key).decrypt(blob)


def new_keypair() -> tuple[str, str]:
    """Returns (public_b64, private_b64) for an institution."""
    sk = PrivateKey.generate()
    return (
        base64.b64encode(bytes(sk.public_key)).decode(),
        base64.b64encode(bytes(sk)).decode(),
    )


def seal_for_institution(public_b64: str, data: dict) -> bytes:
    box = SealedBox(PublicKey(base64.b64decode(public_b64)))
    return box.encrypt(json.dumps(data, ensure_ascii=False).encode())


def seal_bytes_for_institution(public_b64: str, data: bytes) -> bytes:
    return SealedBox(PublicKey(base64.b64decode(public_b64))).encrypt(data)


def open_bytes_as_institution(private_b64: str, blob: bytes) -> bytes:
    return SealedBox(PrivateKey(base64.b64decode(private_b64))).decrypt(blob)


def open_as_institution(private_b64: str, blob: bytes) -> dict:
    box = SealedBox(PrivateKey(base64.b64decode(private_b64)))
    return json.loads(box.decrypt(blob).decode())


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def new_api_secret() -> str:
    return secrets.token_urlsafe(32)


def secret_hash(value: str) -> str:
    return hmac.new(settings.pepper, b"api:" + value.encode(), hashlib.sha256).hexdigest()


def constant_eq(a: str, b: str) -> bool:
    return hmac.compare_digest(a, b)


def _server_box() -> secret.SecretBox:
    """Server-held key, used only for data the server itself must act on without the survivor
    present (trusted-contact number for a missed check-in alert)."""
    key = hashlib.blake2b(settings.pepper, person=b"mela-server-key", digest_size=32).digest()
    return secret.SecretBox(key)


def server_encrypt(text: str) -> bytes:
    return _server_box().encrypt(text.encode())


def server_decrypt(blob: bytes) -> str:
    return _server_box().decrypt(blob).decode()
