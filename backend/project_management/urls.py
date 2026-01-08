from django.contrib import admin
from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from graphene_django.views import GraphQLView


class CORSGraphQLView(GraphQLView):
    def dispatch(self, request, *args, **kwargs):
        response = super().dispatch(request, *args, **kwargs)
        if isinstance(response, JsonResponse):
            response["Access-Control-Allow-Origin"] = "*"
            response["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
            response["Access-Control-Allow-Headers"] = "Content-Type, x-organization-slug"
        return response


urlpatterns = [
    path("admin/", admin.site.urls),
    # GraphQL is consumed cross-origin by the Vite dev server, so exempt CSRF.
    path("graphql", csrf_exempt(CORSGraphQLView.as_view(graphiql=True)), name="graphql"),
]
