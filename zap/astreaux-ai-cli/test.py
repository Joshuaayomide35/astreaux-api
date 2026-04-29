import os
import sys
import requests

API_BASE = "https://app.astreaux.ai"

EMAIL = os.getenv("ASTREAUX_EMAIL") or "Bredrintech@gmail.com"
PASSWORD = os.getenv("ASTREAUX_PASSWORD") or "Sabiere01!"

def main():
    try:
        # 1) Login
        resp = requests.post(
            f"{API_BASE}/api/login",
            json={"email": EMAIL, "password": PASSWORD},
            timeout=20,
        )
        print("Login status:", resp.status_code)
        print("Login body:", resp.text)
        resp.raise_for_status()

        data = resp.json()
        access_token = data.get("accessToken")
        if not access_token:
            print("No accessToken returned.")
            sys.exit(1)

        # 2) Protected call example
        headers = {"Authorization": access_token}  # Backend expects 'JWT <token>' as returned
        me = requests.get(f"{API_BASE}/api/users", headers=headers, timeout=20)
        print("Users status:", me.status_code)
        print("Users body:", me.text)

    except requests.RequestException as e:
        print("HTTP error:", e)
        sys.exit(1)

if __name__ == "__main__":
    main()