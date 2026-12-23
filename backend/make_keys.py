from base64 import urlsafe_b64encode
from cryptography.hazmat.primitives import serialization as z
from cryptography.hazmat.primitives.asymmetric import ec

k = ec.generate_private_key(ec.SECP256R1())
b = lambda x: urlsafe_b64encode(x).decode().rstrip("=")
print("VAPID_PRIVATE_KEY=" + b(k.private_numbers().private_value.to_bytes(32, "big")))
print("VAPID_PUBLIC_KEY=" + b(k.public_key().public_bytes(z.Encoding.X962, z.PublicFormat.UncompressedPoint)))
