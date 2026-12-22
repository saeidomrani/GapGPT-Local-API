import base64
import ctypes
from ctypes import wintypes
import json
import os
import sys


class DATA_BLOB(ctypes.Structure):
    _fields_ = [
        ("cbData", wintypes.DWORD),
        ("pbData", ctypes.POINTER(ctypes.c_byte)),
    ]


def extract_desktop_tokens():
    if sys.platform != "win32":
        raise RuntimeError("Windows DPAPI extraction is only supported on Windows.")

    local_state_path = os.path.expandvars(r"%APPDATA%\GapGPT\Local State")
    auth_path = os.path.expandvars(r"%APPDATA%\GapGPT\desktop-auth.secure.json")

    if not os.path.exists(local_state_path) or not os.path.exists(auth_path):
        raise FileNotFoundError(
            "فایل‌های GapGPT Desktop در %APPDATA%\\GapGPT پیدا نشد. "
            "می‌توانید مستقیم با نام کاربری/رمز یا توکن در داشبورد وارد شوید."
        )

    CryptUnprotectData = ctypes.windll.crypt32.CryptUnprotectData
    CryptUnprotectData.argtypes = [
        ctypes.POINTER(DATA_BLOB),
        ctypes.POINTER(wintypes.LPWSTR),
        ctypes.POINTER(DATA_BLOB),
        ctypes.c_void_p,
        ctypes.c_void_p,
        wintypes.DWORD,
        ctypes.POINTER(DATA_BLOB),
    ]
    CryptUnprotectData.restype = wintypes.BOOL

    def dpapi_decrypt(cipher_bytes):
        in_blob = DATA_BLOB(len(cipher_bytes), (ctypes.c_byte * len(cipher_bytes))(*cipher_bytes))
        out_blob = DATA_BLOB()
        descr = wintypes.LPWSTR()
        ok = CryptUnprotectData(
            ctypes.byref(in_blob),
            ctypes.byref(descr),
            None,
            None,
            None,
            0,
            ctypes.byref(out_blob),
        )
        if not ok:
            raise RuntimeError("CryptUnprotectData failed")
        data = bytes(ctypes.string_at(out_blob.pbData, out_blob.cbData))
        ctypes.windll.kernel32.LocalFree(out_blob.pbData)
        return data

    with open(local_state_path, "r", encoding="utf-8") as f:
        local_state = json.load(f)

    encrypted_key = base64.b64decode(local_state["os_crypt"]["encrypted_key"])
    master_key = dpapi_decrypt(encrypted_key[5:])

    with open(auth_path, "r", encoding="utf-8") as f:
        auth_data = json.load(f)

    cipher_bytes = base64.b64decode(auth_data["ciphertext"])
    nonce = cipher_bytes[3:15]
    payload = cipher_bytes[15:-16]
    tag = cipher_bytes[-16:]

    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    except ImportError:
        raise ImportError("پکیج cryptography نصب نیست. دستور: pip install cryptography")

    decrypted = AESGCM(master_key).decrypt(nonce, payload + tag, None)
    parsed = json.loads(decrypted.decode("utf-8"))

    return {
        "accessToken": parsed.get("accessToken") or parsed.get("access") or "",
        "refreshToken": parsed.get("refreshToken") or parsed.get("refresh") or "",
    }


if __name__ == "__main__":
    try:
        tokens = extract_desktop_tokens()
        print(json.dumps(tokens, ensure_ascii=False))
    except Exception as exc:
        sys.stderr.write(f"{exc}\n")
        sys.exit(1)
