# Saves screenshots of the running app into screenshots/
import os, sys
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
prefix = sys.argv[2] if len(sys.argv) > 2 else "compose"
out = os.path.join(os.path.dirname(__file__), "..", "screenshots")
options = webdriver.ChromeOptions()
options.add_argument("--headless=new")
options.add_argument("--window-size=1366,900")
driver = webdriver.Chrome(options=options)
driver.get(url)
WebDriverWait(driver, 15).until(lambda d: d.find_elements(By.CSS_SELECTOR, ".task-item"))
driver.save_screenshot(os.path.join(out, f"app-{prefix}-tasks.png"))
driver.find_element(By.ID, "tab-dashboard").click()
WebDriverWait(driver, 15).until(lambda d: d.find_element(By.ID, "stat-total").text != "0")
driver.save_screenshot(os.path.join(out, f"app-{prefix}-dashboard.png"))
driver.quit()
print("Saved screenshots to", os.path.abspath(out))
