import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch
from urllib.error import HTTPError

from PIL import Image

import health


class HealthTests(unittest.TestCase):
    def test_changes_and_corruption(self):
        with tempfile.TemporaryDirectory() as folder:
            previous = os.getcwd()
            try:
                os.chdir(folder)
                def git(*args):
                    subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.invalid", *args],
                                   check=True, capture_output=True)
                git("init")
                Path("images").mkdir()
                first = Path("images/box.jpg")
                Image.new("RGB", (1200, 800)).save(first)
                Path("images/old.jpg").write_bytes(first.read_bytes())
                git("add", "images")
                git("commit", "-m", "before")
                Path("images/old.jpg").unlink()
                Image.new("RGB", (1300, 800)).save(first)
                Path("images/copy.jpg").write_bytes(first.read_bytes())
                Path("images/broken.jpg").write_bytes(first.read_bytes()[:100])
                git("add", "-A")
                git("commit", "-m", "after")
                result = health.audit("HEAD^")
                self.assertEqual(len(result["images"]), 2)
                self.assertEqual(len(result["errors"]), 1)
                self.assertIn("broken.jpg",result["errors"][0])
                for message in ["Removed or renamed", "Replaced", "Identical files"]:
                    self.assertTrue(any(message in line for line in result["review"]))
                first.write_bytes(b"changed")
                self.assertIn("differs from committed blob",str(health.audit("HEAD^")["errors"]))
            finally:
                os.chdir(previous)

    def test_external_links(self):
        opener = MagicMock()
        url = "https://wasgij.com/cover.jpg"
        self.assertIn("Skipped",health.probe(opener,"http://localhost/","page"))
        opener.open.assert_not_called()
        with self.assertRaises(ValueError):
            health.SafeRedirect().redirect_request(None,None,302,"",{},"https://other.invalid/")
        response = opener.open.return_value.__enter__.return_value
        response.headers.get_content_maintype.return_value = "image"
        response.read.return_value = b"jpeg"
        self.assertEqual(health.probe(opener,url,"image"),"OK")
        response.headers.get_content_maintype.return_value = "text"
        response.headers.get_content_type.return_value = "text/html"
        self.assertIn("Expected an image",health.probe(opener,url,"image"))
        opener.open.side_effect = HTTPError(url,404,"Missing",{},None)
        self.assertEqual(health.probe(opener,url,"image"),"HTTP 404")
        opener.open.side_effect = HTTPError(url,429,"Pause",{},None)
        with patch("health.build_opener",return_value=opener), patch("health.time.sleep"):
            result = health.check_links({url:"image",url+"2":"image"})
        self.assertEqual(result[url],"HTTP 429")
        self.assertIn("Skipped",result[url+"2"])
