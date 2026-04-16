from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()

    print("=== Testing Daily Schedule App ===\n")

    # Go to login first
    page.goto("http://localhost:3000/login")
    page.wait_for_load_state("networkidle")
    print("1. Login page loaded")

    # Take screenshot
    page.screenshot(path="test-1-login.png", full_page=True)

    # Note: Login would require valid credentials
    # For now, let's just verify the pages load without errors

    print("\n2. Checking console for errors...")
    errors = []
    page.on(
        "console", lambda msg: errors.append(msg.text) if msg.type == "error" else None
    )

    # Visit main page (might redirect to login)
    page.goto("http://localhost:3000/")
    page.wait_for_load_state("networkidle")
    page.screenshot(path="test-2-homepage.png", full_page=True)
    print("   Homepage loaded")

    # Check for exam section
    exam_section = page.locator("text=Exam Countdown").count()
    print(f"   Exam Countdown section found: {exam_section > 0}")

    print("\n=== Test Complete ===")
    if errors:
        print(f"Console errors found: {len(errors)}")
        for e in errors[:5]:
            print(f"  - {e}")
    else:
        print("No console errors")

    browser.close()
    print("\nScreenshots saved: test-1-login.png, test-2-homepage.png")
