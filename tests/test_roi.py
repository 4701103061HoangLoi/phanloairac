import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import roi


class TestROI(unittest.TestCase):
    def setUp(self):
        self.data = dict(image_width=100, image_height=50, bins=[
            dict(id=name, polygon=[[x, 5], [x+20, 5], [x+20, 25], [x, 25]])
            for x, name in zip((5, 35, 65), sorted(roi.IDS))
        ])

    def test_point(self):
        polygon = self.data["bins"][0]["polygon"]
        self.assertTrue(roi.inside(polygon, [10, 10]))
        self.assertTrue(roi.inside(polygon, [5, 5]))
        self.assertFalse(roi.inside(polygon, [26, 10]))

    def test_save_reload(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(roi, "FILE", Path(folder)/"roi.json"):
            self.assertIsNone(roi.load())
            roi.save(self.data)
            self.assertEqual(roi.load(), self.data)
            self.data["bins"][1]["id"] = self.data["bins"][0]["id"]
            with self.assertRaises(ValueError):
                roi.save(self.data)
            self.assertNotEqual(roi.load(), self.data)

    def test_invalid_polygons(self):
        for p in (
            [[6, 6], [9, 6], [9, 9], [6, 9]],
            [[25, 5], [30, 5], [30, 15], [25, 15]],
            [[0, 10], [30, 10], [30, 15], [0, 15]],
            [[30, 5], [45, 25], [45, 5], [30, 25]],
            [[30, 5], [45, 5], [45, 25], [30, 50]],
            [[30, 5], [45, 5], [45, 25]],
        ):
            with self.subTest(p=p), self.assertRaises(ValueError):
                self.data["bins"][1]["polygon"] = p
                roi.validate(self.data)

    def test_filter_bounds_and_legacy(self):
        self.assertEqual(roi.validate(self.data), self.data)
        filters = dict(chai_nhua=60, giay=55, rac_khac=65, minArea=0.1,
                       maxArea=30, maxAspect=8, stableFrames=3, stillMs=1800,
                       zone=[0, 0, 99, 49])
        self.data["filters"] = filters
        self.assertEqual(roi.validate(self.data), self.data)
        for invalid in (dict(zone=[0, 0, 55, 45]), dict(giay=101), dict(minArea=40),
                        dict(stableFrames=2), dict(stillMs=0), dict(maxAspect=float("nan"))):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                roi.validate(dict(self.data, filters=filters | invalid))
