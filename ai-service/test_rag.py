from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

health = client.get("/health")
print("HEALTH:", health.status_code, health.json())
assert health.status_code == 200
assert health.json()["indexedRecords"] == 100

queries = [
    "এনআইডি সংশোধন ফি কত টাকা?",
    "নতুন দোকান দিতে চাইলে কী কাগজ লাগে আর খরচ কত?",
    "What is the e-Mutation fee?",
    "মঙ্গল গ্রহে যাওয়ার ভিসা ফি কত?",
    "moon e thakar jonno nid card baanbo?",
    "mars er jonno passport banaite ki lagbey?",
    "চাঁদে থাকার জন্য এনআইডি কার্ড বানাবো",
    "মঙ্গল গ্রহে যাওয়ার পাসপোর্ট বানাতে কী লাগে?",
]

for q in queries:
    res = client.post("/ask", json={"question": q, "language": "bn", "top_k": 2})
    assert res.status_code == 200
    data = res.json()
    print(f"\nQUERY: {q}")
    if not data["records"]:
        print("  -> NO MATCH (FR10 Not Verified)")
    for r in data["records"]:
        print(
            f"  -> id={r['id']} service={r['serviceId']} "
            f"sim={r['similarity']} src={r['sourceName']}"
        )
