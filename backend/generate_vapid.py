"""
Run once: python backend/generate_vapid.py
Generates VAPID keys and writes them to backend/.env
"""
from py_vapid import Vapid
from pathlib import Path
import base64

def main():
    vapid = Vapid()
    vapid.generate_keys()

    private_key = vapid.private_pem().decode("utf-8")
    public_key = base64.urlsafe_b64encode(
        vapid.public_key.public_bytes(
            encoding=__import__("cryptography.hazmat.primitives.serialization", fromlist=["Encoding"]).Encoding.X962,
            format=__import__("cryptography.hazmat.primitives.serialization", fromlist=["PublicFormat"]).PublicFormat.UncompressedPoint,
        )
    ).decode("utf-8").rstrip("=")

    env_path = Path(__file__).parent / ".env"
    env_content = f"""VAPID_PRIVATE_KEY={private_key.strip()}
VAPID_PUBLIC_KEY={public_key}
VAPID_EMAIL=mailto:alejo@lifeos.local
PUSH_HOUR=21
PORT=3002
"""
    env_path.write_text(env_content)
    print(f"VAPID keys generadas y guardadas en {env_path}")
    print(f"Public key (para frontend): {public_key}")


if __name__ == "__main__":
    main()
