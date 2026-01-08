import graphene

from core.schema import Mutation as CoreMutation
from core.schema import Query as CoreQuery


class Query(CoreQuery, graphene.ObjectType):
    """Aggregate project-level queries."""


class Mutation(CoreMutation, graphene.ObjectType):
    """Aggregate project-level mutations."""


schema = graphene.Schema(query=Query, mutation=Mutation)
