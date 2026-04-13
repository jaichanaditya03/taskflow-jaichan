"""
Integration tests for the TaskFlow API.

Covers:
  1. Successful registration
  2. Duplicate-email rejection (400)
  3. Wrong-password login (401)
  4. Unauthenticated access (401)
  5. Full task CRUD lifecycle (create → read → update → delete)
  6. Project stats endpoint
  7. Filtered task listing
"""

import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


# ── Helpers ──────────────────────────────────────────────────────────────

async def _register(client: AsyncClient, email: str, name: str = "Test") -> dict:
    resp = await client.post(
        "/auth/register",
        json={"name": name, "email": email, "password": "strongpass123"},
    )
    return resp.json()


def _auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# ── 1. Register ──────────────────────────────────────────────────────────

async def test_register_success(client: AsyncClient):
    resp = await client.post(
        "/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "securepass123",
        },
    )
    assert resp.status_code == 201
    data = resp.json()

    assert "token" in data
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["name"] == "Alice"
    # Password must never leak to the client
    assert "password" not in data["user"]


# ── 2. Duplicate email ──────────────────────────────────────────────────

async def test_register_duplicate_email(client: AsyncClient):
    # First registration succeeds
    await client.post(
        "/auth/register",
        json={
            "name": "Bob",
            "email": "bob_dup@example.com",
            "password": "securepass123",
        },
    )
    # Second with the same email must fail
    resp = await client.post(
        "/auth/register",
        json={
            "name": "Bobby",
            "email": "bob_dup@example.com",
            "password": "securepass123",
        },
    )
    assert resp.status_code == 400
    body = resp.json()
    assert body["error"] == "validation failed"
    assert "email" in body["fields"]


# ── 3. Wrong password ──────────────────────────────────────────────────

async def test_login_wrong_password(client: AsyncClient):
    await client.post(
        "/auth/register",
        json={
            "name": "Carol",
            "email": "carol@example.com",
            "password": "correctpassword",
        },
    )
    resp = await client.post(
        "/auth/login",
        json={"email": "carol@example.com", "password": "wrongpassword"},
    )
    assert resp.status_code == 401
    assert resp.json() == {"error": "unauthorized"}


# ── 4. Unauthenticated access ──────────────────────────────────────────

async def test_unauthed_access(client: AsyncClient):
    resp = await client.get("/projects/")
    assert resp.status_code == 401
    assert resp.json() == {"error": "unauthorized"}


# ── 5. Full task CRUD ──────────────────────────────────────────────────

async def test_task_crud(client: AsyncClient):
    # Register
    reg = await _register(client, "crud@example.com", "CRUD User")
    headers = _auth_headers(reg["token"])

    # Create project
    proj_resp = await client.post(
        "/projects/",
        json={"name": "CRUD Project", "description": "For CRUD testing"},
        headers=headers,
    )
    assert proj_resp.status_code == 201
    project_id = proj_resp.json()["id"]

    # Create task
    task_resp = await client.post(
        f"/projects/{project_id}/tasks",
        json={"title": "My Task", "priority": "high"},
        headers=headers,
    )
    assert task_resp.status_code == 201
    task_data = task_resp.json()
    task_id = task_data["id"]
    assert task_data["status"] == "todo"
    assert task_data["priority"] == "high"
    assert task_data["project_id"] == project_id

    # Update task
    patch_resp = await client.patch(
        f"/tasks/{task_id}",
        json={"status": "in_progress", "title": "Updated Task"},
        headers=headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "in_progress"
    assert patch_resp.json()["title"] == "Updated Task"

    # Delete task (user is project owner → allowed)
    del_resp = await client.delete(f"/tasks/{task_id}", headers=headers)
    assert del_resp.status_code == 204


# ── 6. Project stats ───────────────────────────────────────────────────

async def test_project_stats(client: AsyncClient):
    reg = await _register(client, "stats@example.com", "Stats User")
    headers = _auth_headers(reg["token"])
    user_id = reg["user"]["id"]

    # Create project
    proj = await client.post(
        "/projects/", json={"name": "Stats Project"}, headers=headers
    )
    pid = proj.json()["id"]

    # Create tasks with different statuses
    for title, st in [("T1", "todo"), ("T2", "in_progress"), ("T3", "done")]:
        await client.post(
            f"/projects/{pid}/tasks",
            json={"title": title, "status": st, "assignee_id": user_id},
            headers=headers,
        )

    # Fetch stats
    resp = await client.get(f"/projects/{pid}/stats", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["by_status"] == {"todo": 1, "in_progress": 1, "done": 1}
    assert user_id in data["by_assignee"]
    assert data["by_assignee"][user_id]["count"] == 3


# ── 7. Filtered task listing ───────────────────────────────────────────

async def test_filtered_tasks(client: AsyncClient):
    reg = await _register(client, "filter@example.com", "Filter User")
    headers = _auth_headers(reg["token"])

    proj = await client.post(
        "/projects/", json={"name": "Filter Project"}, headers=headers
    )
    pid = proj.json()["id"]

    await client.post(
        f"/projects/{pid}/tasks",
        json={"title": "Todo Task", "status": "todo"},
        headers=headers,
    )
    await client.post(
        f"/projects/{pid}/tasks",
        json={"title": "Done Task", "status": "done"},
        headers=headers,
    )

    # Filter by status=todo
    resp = await client.get(
        f"/projects/{pid}/tasks", params={"status": "todo"}, headers=headers
    )
    assert resp.status_code == 200
    tasks = resp.json()
    assert len(tasks) == 1
    assert tasks[0]["title"] == "Todo Task"
