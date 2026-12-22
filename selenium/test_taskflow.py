"""
TaskFlow - Selenium WebDriver UI tests (CSC418 final term)
Author: Muhammad Ahmad (FA23-BSE-217)

Run:
  pip install -r requirements.txt
  python test_taskflow.py                         (Docker Compose, port 8080)
  set APP_URL=http://localhost:8081  then run     (Kubernetes)
  set HEADLESS=1 to run without a browser window
"""
import os
import time
import unittest

from selenium import webdriver
from selenium.common.exceptions import StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

APP_URL = os.environ.get("APP_URL", "http://localhost:8080")


class TaskFlowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        options = webdriver.ChromeOptions()
        if os.environ.get("HEADLESS"):
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1366,900")
        # Selenium Manager downloads the matching ChromeDriver automatically
        cls.driver = webdriver.Chrome(options=options)
        cls.wait = WebDriverWait(cls.driver, 15, ignored_exceptions=[StaleElementReferenceException])

    @classmethod
    def tearDownClass(cls):
        cls.driver.quit()

    def setUp(self):
        self.driver.get(APP_URL)
        self.wait_for_page()

    def wait_for_page(self):
        # Both requests must finish: server info and the task list
        self.wait.until(lambda d: self.find("instance-id").text not in ("", "loading…"))
        self.wait.until(lambda d: self.find("task-list").get_attribute("data-loaded"))

    def find(self, element_id):
        return self.driver.find_element(By.ID, element_id)

    def visible_titles(self):
        items = self.driver.find_elements(By.CSS_SELECTOR, "#task-list .task-title")
        return [item.text for item in items if item.is_displayed()]

    def add_task(self, title):
        self.find("task-title").send_keys(title)
        self.find("task-course").send_keys("CSC418 DevOps")
        self.find("add-btn").click()
        self.wait.until(lambda d: "Task added" in self.find("form-status").text)

    def delete_task(self, title):
        for item in self.driver.find_elements(By.CSS_SELECTOR, "#task-list .task-item"):
            if title in item.text:
                item.find_element(By.CLASS_NAME, "delete-btn").click()
                self.wait.until(lambda d: title not in self.visible_titles())
                return

    def test_1_homepage_loads(self):
        self.assertIn("TaskFlow", self.driver.title)
        self.assertEqual(self.find("app-title").text, "TaskFlow Task Manager")

    def test_2_backend_api_responds(self):
        self.assertNotEqual(self.find("instance-id").text, "unknown")
        status = self.driver.execute_async_script(
            "const done = arguments[0];"
            "fetch('/health').then(r => r.json()).then(done);"
        )
        self.assertEqual(status, {"status": "ok", "db": "connected"})

    def test_3_empty_form_is_not_submitted(self):
        self.find("add-btn").click()
        valid = self.driver.execute_script("return document.getElementById('task-form').checkValidity()")
        self.assertFalse(valid)
        self.assertEqual(self.find("form-status").text, "")

    def test_4_added_task_is_saved_in_database(self):
        title = f"Selenium task {int(time.time())}"
        self.add_task(title)
        self.driver.refresh()  # reload: the task must come back from PostgreSQL
        self.wait_for_page()
        self.wait.until(lambda d: title in self.visible_titles())
        self.delete_task(title)

    def test_5_done_filter(self):
        title = f"Selenium filter {int(time.time())}"
        self.add_task(title)
        done_button = self.driver.find_element(By.CSS_SELECTOR, "[data-filter='done']")
        done_button.click()
        self.assertNotIn(title, self.visible_titles())
        self.driver.find_element(By.CSS_SELECTOR, "[data-filter='all']").click()
        first = self.driver.find_element(By.CSS_SELECTOR, "#task-list .task-item")
        first.find_element(By.CLASS_NAME, "task-check").click()
        self.wait.until(lambda d: "done" in first.get_attribute("class"))
        done_button.click()
        self.assertIn(title, self.visible_titles())
        self.delete_task(title)

    def test_6_dashboard_navigation(self):
        self.find("tab-dashboard").click()
        self.wait.until(lambda d: int(self.find("stat-total").text) > 0)
        self.assertTrue(self.find("view-dashboard").is_displayed())
        self.assertFalse(self.find("view-tasks").is_displayed())


if __name__ == "__main__":
    unittest.main(verbosity=2)
