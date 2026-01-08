import pytest
from django.test import Client
from django.urls import reverse

from .models import Organization, Project


@pytest.mark.django_db
def test_graphql_project_listing():
    org = Organization.objects.create(name="Acme", slug="acme", contact_email="team@acme.com")
    Project.objects.create(name="Launch", status="ACTIVE", organization=org)
    client = Client()
    query = """
    query($org: String!){
      projects(organizationSlug: $org) {
        edges { node { name status } }
      }
    }
    """
    response = client.post(
        reverse("graphql"),
        data={"query": query, "variables": {"org": "acme"}},
        content_type="application/json",
    )
    assert response.status_code == 200
    data = response.json()["data"]["projects"]["edges"]
    assert data[0]["node"]["name"] == "Launch"
