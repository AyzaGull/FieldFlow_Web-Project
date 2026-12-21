"""Destructive demo scenarios for an isolated, freshly seeded instance."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get("FIELDFLOW_UI", "http://localhost:4200")
with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"),
        args=os.environ.get("CHROMIUM_FLAGS", "").split(),
    )
    page = b.new_context(
        viewport={"width": 1280, "height": 850},
        permissions=["geolocation"],
        geolocation={"latitude": 31.5, "longitude": 74.3},
    ).new_page()
    page.set_default_timeout(12000)
    page.on("pageerror", lambda e: print("PAGEERROR", str(e)[:180]))
    page.on(
        "console",
        lambda m: (
            print("console", m.text[:240])
            if m.type == "error" and "net::" not in m.text
            else None
        ),
    )
    page.on(
        "response",
        lambda r: (
            print("HTTP", r.url, r.status)
            if r.status >= 400 and "/api/" in r.url
            else None
        ),
    )
    page.route("https://**/*", lambda r: r.abort())

    def visit(path):
        page.goto(url + path, wait_until="domcontentloaded")
        page.wait_for_timeout(850)
        print(path, page.locator("body").inner_text()[-115:].replace("\n", " "))

    def login(name, pw):
        visit("/login")
        page.locator("input[type=email]").fill(name + "@fieldflow.test")
        page.locator("input[type=password]").fill(pw)
        page.get_by_role("button", name="Sign in").click()
        page.wait_for_url("**/dashboard" if name == "admin" else "**/field/jobs")
        page.wait_for_timeout(800)

    try:
        login("admin", "Admin@123")
        visit("/office/customers/new")
        page.locator("ff-input[name=name] input").fill("Demo Depot")
        page.get_by_role("button", name="Save customer").click()
        page.get_by_role("heading", name="Demo Depot").wait_for()
        page.get_by_text("+ Add site").click()
        for k, value in [
            ("name", "Workshop"),
            ("addressLine", "12 Garden Road"),
            ("city", "Karachi"),
        ]:
            page.locator(f"ff-input[name={k}] input").fill(value)
        page.locator(".leaflet-container").click(position={"x": 150, "y": 120})
        assert page.locator("ff-input[name=latitude] input").input_value()
        page.get_by_role("button", name="Save site").click()
        page.get_by_text("Workshop", exact=True).wait_for()
        print("site saved with map")
        visit("/office/staff/new")
        for k, value in [
            ("fullName", "Test Staff"),
            ("email", "new@fieldflow.test"),
            ("password", "Staff@123"),
        ]:
            page.locator(f"ff-input[name={k}] input").fill(value)
        page.get_by_role("button", name="Save staff member").click()
        page.get_by_text("Test Staff", exact=True).wait_for()
        print("user saved")
        visit("/office/customers")
        page.locator("input[type=search]").fill("nonexistent")
        page.get_by_text("No matching records").wait_for()
        visit("/office/schedule/week")
        assert page.locator("thead th").count() == 8
        visit("/office/schedule/day")
        page.get_by_role("link", name="Assign", exact=True).first.click()
        page.locator("dialog select").select_option(label="Sara Malik")
        page.locator("dialog button").last.click()
        page.get_by_text("Job assigned", exact=True).wait_for()
        print("day assignment saved")
        visit("/office/map")
        assert page.locator(".ff-marker-staff").count() == 2
        page.get_by_text("Ayesha Khan", exact=True).click()
        page.locator(".ff-marker-site").wait_for()
        visit("/office/jobs/1")
        page.wait_for_function(
            'Array.from(document.querySelectorAll(\'img[alt="Site photo"],img[alt="Customer signature"]\')).filter(i=>i.naturalWidth>0).length===2'
        )
        print("seed images displayed")
        visit("/office/jobs/5")
        second = page.context.new_page()
        second.set_default_timeout(5500)
        second.goto(url + "/office/jobs/5")
        for tab in [second, page]:
            tab.get_by_role("button", name="Reassign").click()
        page.locator("dialog select").select_option(label="Ayesha Khan")
        page.locator("dialog button").last.click()
        page.get_by_text("Job assigned", exact=True).wait_for()
        second.locator("dialog select").select_option(label="Sara Malik")
        second.locator("dialog button").last.click()
        second.get_by_text(
            "This job was changed by someone else", exact=True
        ).wait_for()
        second.get_by_role("button", name="Reload").click()
        second.get_by_text("Ayesha Khan", exact=True).first.wait_for()
        second.close()
        print("conflict reloaded")
        visit("/office/jobs/new")
        page.locator("ff-input[name=title] input").fill("Browser visit")
        page.locator("select[formcontrolname=customerId]").select_option(index=1)
        page.locator("select[formcontrolname=siteId]").select_option(index=1)
        page.get_by_text("Save job", exact=True).click()
        page.get_by_role("heading", name="Browser visit").wait_for()
        print("job created")
        page.evaluate("localStorage.clear()")
        page.set_viewport_size({"width": 390, "height": 844})
        login("ayesha.khan", "Staff@123")
        page.get_by_text("I understand — start duty").click()
        page.get_by_text("Go off duty").wait_for()
        visit("/office/jobs")
        assert "/field/jobs" in page.url
        visit("/field/jobs/2")
        page.get_by_text("Complete job & write report").click()
        page.locator("textarea").fill("All filters installed")
        page.locator("input[type=file]").set_input_files(
            Path(__file__).resolve().parents[1]
            / "backend/FieldFlow.API/storage/seed/job1-photo.jpg"
        )
        pad = page.locator("canvas")
        pad.scroll_into_view_if_needed()
        box = pad.bounding_box()
        page.mouse.move(box["x"] + 15, box["y"] + 70)
        page.mouse.down()
        for i in range(4):
            page.mouse.move(
                box["x"] + 45 + 40 * i, box["y"] + 40 + 50 * (i % 2), steps=8
            )
        page.mouse.up()
        page.context.set_offline(True)
        page.get_by_text("Submit report").click()
        page.get_by_text("Waiting to send", exact=True).first.wait_for()
        print("offline queued")
        page.context.set_offline(False)
        page.get_by_text("Report submitted ✓").wait_for()
        print("online sent")
        visit("/field/profile")
        visit("/field/jobs")
        print("width", page.evaluate("document.body.scrollWidth"))
        assert page.evaluate("document.body.scrollWidth") == 390
        page.context.set_offline(True)
        page.get_by_text("Go off duty", exact=True).click()
        page.get_by_text("Tracking stopped here. Reconnect to close the shift.", exact=True).wait_for()
        with page.expect_response("**/api/field/duty/end") as closed:
            page.context.set_offline(False)
        assert closed.value.ok
        print("offline duty stop acknowledged")
        page.reload()
        page.get_by_text("Go on duty", exact=True).wait_for()
        page.get_by_text("Log out", exact=True).click()
        page.wait_for_url("**/login")
        print("UI done")
    finally:
        print(page.locator("body").inner_text()[-430:])
