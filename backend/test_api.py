import json
import urllib.request

BASE = "http://localhost:8000"

def test(name, method, endpoint, body=None):
    print(f"\n{'='*60}")
    print(f"  {name}")
    print(f"{'='*60}")
    try:
        if method == "GET":
            req = urllib.request.Request(f"{BASE}{endpoint}")
        else:
            req = urllib.request.Request(
                f"{BASE}{endpoint}",
                data=json.dumps(body).encode(),
                headers={"Content-Type": "application/json"},
            )
        res = urllib.request.urlopen(req, timeout=30)
        data = json.loads(res.read())
        print(json.dumps(data, indent=2)[:800])
        print(f"\n  STATUS: OK")
    except Exception as e:
        print(f"  ERROR: {e}")

test("Health Check", "GET", "/health")

test("Legacy Archeologist (Gemini LLM)", "POST", "/api/v1/archeologist", {
    "code": "class UserService:\n    def __init__(self):\n        self.db = Database()\n    async def get_user(self, uid):\n        return self.db.find(uid)\n",
    "language": "python",
})

test("Blast Radius (AST Parser)", "POST", "/api/v1/ast/blast-radius", {
    "code": "def foo():\n    bar()\ndef bar():\n    baz()\ndef baz():\n    pass\n",
    "language": "python",
})

test("Gatekeeper - PASS (simple code)", "POST", "/api/v1/gatekeeper/evaluate", {
    "code": "def add(a, b):\n    return a + b\n",
    "language": "python",
})

test("Gatekeeper - FAIL (complex code)", "POST", "/api/v1/gatekeeper/evaluate", {
    "code": (
        "def nightmare(x, y, z):\n"
        "    if x > 0:\n"
        "        if y > 0:\n"
        "            for i in range(x):\n"
        "                if i % 2 == 0:\n"
        "                    for j in range(y):\n"
        "                        if j > i:\n"
        "                            try:\n"
        "                                r = x / (j - i)\n"
        "                            except ZeroDivisionError:\n"
        "                                pass\n"
        "                            if r > 10 and z:\n"
        "                                return True\n"
        "    return False\n"
    ),
    "language": "python",
    "max_cyclomatic_complexity": 5,
})

test("Code-to-Doc Sync (Gemini LLM)", "POST", "/api/v1/sync/code-to-doc", {
    "code": "async def process_payment(amount, currency):\n    validated = validate(amount)\n    return charge(validated, currency)\n",
    "language": "python",
})
