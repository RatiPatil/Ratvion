import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from main import app
class GatewayTest(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
    def test_health(self):
        self.assertEqual(self.client.get("/health").json(), {"status":"up"})
    @patch.dict(os.environ,{"AI_INTERNAL_TOKEN":"test-only","OLLAMA_URL":""})
    def test_missing_auth(self):
        self.assertEqual(self.client.post("/mentor",json={"mode":"CODING_HINT","topic":"loops"}).status_code,403)
    @patch.dict(os.environ,{"AI_INTERNAL_TOKEN":"test-only","OLLAMA_URL":""})
    def test_missing_model(self):
        self.assertEqual(self.client.post("/mentor",headers={"X-Internal-Token":"test-only"},json={"mode":"CODING_HINT","topic":"loops"}).status_code,503)
    def test_invalid_mode(self):
        self.assertEqual(self.client.post("/mentor",json={"mode":"BAD","topic":"loops"}).status_code,422)
if __name__=="__main__": unittest.main()
