from django.test import TestCase

from .models import Major


class MajorAPITests(TestCase):

    @classmethod
    def setUpTestData(cls):

        Major.objects.bulk_create([
            Major(name=f"Major {i:02d}")
            for i in range(25)
        ])

        Major.objects.create(
            name="Computer Engineering",
        )

    def test_major_pagination(self):

        response = self.client.get(
            "/api/v1/majors/",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 26)
        self.assertEqual(len(response.json()["results"]), 20)
        self.assertIsNotNone(response.json()["next"])
        self.assertIsNone(response.json()["previous"])

        response = self.client.get("/api/v1/majors/?page=2")

        self.assertEqual(len(response.json()["results"]), 6)
        self.assertIsNone(response.json()["next"])

    def test_major_search(self):

        response = self.client.get(
            "/api/v1/majors/?query=computer",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 1)
        self.assertEqual(
            response.json()["results"][0]["name"],
            "Computer Engineering",
        )

    def test_invalid_page(self):

        response = self.client.get(
            "/api/v1/majors/?page=0",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_INPUT",
        )

    def test_nonexistent_page(self):

        response = self.client.get(
            "/api/v1/majors/?page=99",
        )

        self.assertEqual(response.status_code, 404)
        self.assertEqual(
            response.json()["code"],
            "NOT_FOUND",
        )