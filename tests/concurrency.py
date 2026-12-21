"""Run on a disposable fresh seed. Creates jobs and submits a report."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path
from threading import Barrier
from uuid import uuid4

import requests

BASE = "http://127.0.0.1:5080/api/"


def request(path, token="", method="GET", **kwargs):
    return requests.request(method, BASE + path, timeout=15,
                            headers={"Authorization": "Bearer " + token}, **kwargs)


def data(response, status=200):
    assert response.status_code == status, (response.status_code, response.text[:300])
    return response.json()["data"]


def login(name, password):
    body = dict(email=name + "@fieldflow.test", password=password)
    return data(request("auth/login", method="POST", json=body))["accessToken"]


def race(action, expected):
    ready = Barrier(2, timeout=10)

    def run(index):
        ready.wait()
        return action(index)

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(run, range(2)))
    statuses = sorted(r.status_code for r in responses)
    assert statuses == expected, [r.text[:300] for r in responses]
    print(action.__name__, statuses)
    return responses


office = login("planner", "Planner@123")
staff = login("sara.malik", "Staff@123")
today = data(request("meta"))["today"]
job = dict(title="Test visit", jobDate=today, siteId=1, windowStart="09:00",
           windowEnd="10:00", priority="Normal")
yesterday = str(date.fromisoformat(today) - timedelta(days=1))
assert request("jobs", office, "POST", json=dict(job, jobDate=yesterday)).status_code == 400
created = data(request("jobs", office, "POST", json=job), 201)
path = f"jobs/{created['id']}"


def assign(index):
    body = dict(assignedUserId=3 + index, rowVersion=created["rowVersion"])
    return request(path + "/assign", office, "POST", json=body)


attempts = race(assign, [200, 409])
winner = next(i for i, r in enumerate(attempts) if r.ok)
assert attempts[1 - winner].json()["error"]["code"] == "CONCURRENCY_CONFLICT"
current = data(request(path, office))
assert current["assignedUserId"] == 3 + winner
assert current["rowVersion"] == created["rowVersion"] + 1

ids = [data(request("jobs", office, "POST", json=dict(job, assignedUserId=5)), 201)["id"]
       for _ in range(2)]


def start(index):
    return request(f"field/jobs/{ids[index]}/start", staff, "POST")


attempts = race(start, [200, 409])
started = data(next(r for r in attempts if r.ok))
path = f"jobs/{started['id']}"
edit = dict(job, rowVersion=started["rowVersion"])
assert request(path, office, "PUT", json=edit).status_code == 409
seed = Path(__file__).resolve().parents[1] / "backend/FieldFlow.API/storage/seed"
files = {"photos": ("photo.jpg", (seed / "job1-photo.jpg").read_bytes()),
         "signature": ("sign.png", (seed / "job1-signature.png").read_bytes())}
report = dict(notes="Visit finished", clientSubmissionId=str(uuid4()))


def complete(index):
    return request("field/" + path + "/complete", staff, "POST", data=report, files=files)


responses = race(complete, [200, 201])
assert responses[0].json()["data"] == responses[1].json()["data"]
history = data(request(path + "/history", office))
assert sum(item["newStatus"] == "Completed" for item in history) == 1
print("Concurrent writes and job date/status rules passed")
