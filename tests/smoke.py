"""Run only against a disposable fresh seed. This test changes accounts, jobs and reports."""

from pathlib import Path
from uuid import uuid4
import requests

base = "http://127.0.0.1:5080/api/"
count = 0


def call(path, token="", method="GET", payload=None, status=200, **kwargs):
    global count
    r = requests.request(
        method,
        base + path,
        headers={"Authorization": "Bearer " + token} if token else {},
        json=payload,
        timeout=15,
        **kwargs,
    )
    print(method, path, r.status_code, flush=True)
    assert r.status_code == status, r.text[:500]
    count += 1
    if path.startswith("files/") and status == 200:
        assert r.content and r.headers["Content-Type"].startswith("image/")
        return
    body = r.json()
    assert body["success"] == (status < 400)
    assert "passwordHash" not in r.text
    return body["data"] if status < 400 else body["error"]["code"]


def login(name, pw="Staff@123", status=200):
    result = call(
        "auth/login",
        "",
        "POST",
        dict(email=name + "@fieldflow.test", password=pw),
        status,
    )
    return result["accessToken"] if status == 200 else result


call("health")
today = call("meta")["today"]
a = login("admin", "Admin@123")
p = login("planner", "Planner@123")
f = login("ayesha.khan")
b = login("bilal.ahmed")
s = login("sara.malik")
assert login("old.staff", status=403) == "ACCOUNT_INACTIVE"
assert login("admin", "bad", 401) == "INVALID_CREDENTIALS"
call("users", status=401)
call("users", p, status=403)
call("jobs", f, status=403)
for path in [
    "auth/me",
    "users",
    "users/field-staff",
    "users/3",
    "customers?search=green",
    "customers/lookup",
    "customers/3",
    "sites?customerId=3&city=Karachi",
    "sites/lookup?customerId=3",
    "sites/1",
    "jobs?overdue=true",
    "jobs/5",
    "jobs/5/history",
    "dashboard/summary",
    "schedule/day",
    "schedule/week",
    "map/staff-positions",
    "jobs/1/report",
    "files/1",
]:
    result = call(path, a)
    if path == "schedule/week":
        assert len(result["days"]) == 7
    if path == "dashboard/summary":
        assert result["inProgress"] == 2
call("auth/me/profile", a, "PUT", dict(fullName="Admin Test"))
u = dict(
    fullName="Tester",
    email="tester@fieldflow.test",
    role="Planner",
    isActive=True,
    password="Password123",
)
uid = call("users", a, "POST", u, 201)["id"]
call("users", a, "POST", u, 409)
u.pop("password")
call("users/" + str(uid), a, "PUT", u)
call(f"users/{uid}/reset-password", a, "POST", dict(newPassword="Changed123"))
test = login("tester", "Changed123")
call(
    "auth/me/change-password",
    test,
    "POST",
    dict(currentPassword="Changed123", newPassword="NewPass123"),
)
call("users/1/status", a, "PATCH", dict(isActive=False), 409)
call(f"users/{uid}/status", a, "PATCH", dict(isActive=False))
call("auth/me", test, status=401)
call(f"users/{uid}", a, "DELETE")
c = dict(name="Test Co")
cid = call("customers", p, "POST", c, 201)["id"]
call("customers", p, "POST", c, 409)
call(f"customers/{cid}", p, "PUT", c)
site = dict(
    name="Main",
    customerId=cid,
    addressLine="Main Road",
    city="Lahore",
    latitude=31,
    longitude=74,
)
sid = call("sites", p, "POST", site, 201)["id"]
call(f"sites/{sid}", p, "PUT", site)
call(f"customers/{cid}", p, "DELETE", status=409)
call("sites/1", p, "DELETE", status=409)
job = dict(
    title="Test Job",
    jobDate=today,
    siteId=sid,
    windowStart="08:00",
    windowEnd="09:00",
    priority="Normal",
)
call("jobs", p, "POST", dict(job, windowEnd="07:00"), 400)
jid = call("jobs", p, "POST", job, 201)["id"]
path = f"jobs/{jid}"
call(path, p, "PUT", dict(job, rowVersion=1))
call(path + "/assign", p, "POST", dict(rowVersion=2, assignedUserId=3))
assert (
    call(path + "/assign", a, "POST", dict(rowVersion=2, assignedUserId=4), 409)
    == "CONCURRENCY_CONFLICT"
)
call(path + "/assign", a, "POST", dict(rowVersion=3, assignedUserId=4))
call(path + "/unassign", a, "POST", dict(rowVersion=4))
assert len(call(path + "/history", a)) == 4
call(path, a, "DELETE")
call(f"sites/{sid}", p, "DELETE")
call(f"customers/{cid}", p, "DELETE")
assert 9 in [j["id"] for j in call("field/jobs", f)]
call("field/jobs/2", f)
call("field/jobs/2", b, status=403)
call("files/1", b, status=403)
for j, t in [(3, f), (10, b), (1, f)]:
    call(f"field/jobs/{j}/start", t, "POST", status=409)
call("field/jobs/8/start", s, "POST")
call("field/jobs/8/fail", s, "POST", dict(reason=""), 400)
call("field/jobs/8/fail", s, "POST", dict(reason="Locked"))
call("field/duty", s)
call("field/duty/end", s, "POST")
ping = dict(latitude=31, longitude=74, accuracyMeters=5)
assert call("field/location-pings", s, "POST", ping, 409) == "NOT_ON_DUTY"
call("field/duty/start", s, "POST")
call("field/location-pings", s, "POST", ping)
assert any(w["userId"] == 5 for w in call("map/staff-positions", a))
call("field/duty/end", s, "POST")
seed = Path(__file__).resolve().parents[1] / "backend/FieldFlow.API/storage/seed"
data = dict(notes="Completed", clientSubmissionId=str(uuid4()))
for status, image in [
    (415, b"invalid image"),
    (413, b"x" * 8400000),
    (201, (seed / "job1-photo.jpg").read_bytes()),
    (200, b"retry"),
]:
    call(
        "field/jobs/2/complete",
        f,
        "POST",
        status=status,
        data=data,
        files={
            "photos": ("a.jpg", image),
            "signature": ("b.png", (seed / "job1-signature.png").read_bytes()),
        },
    )
report = call("jobs/2/report", p)
call("files/" + str(report["signature"]["id"]), p)
assert len([x for x in call("jobs/2/history", p) if x["newStatus"] == "Completed"]) == 1
call("auth/logout", f, "POST")
print(count, "HTTP checks passed")
