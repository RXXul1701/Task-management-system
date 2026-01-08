from __future__ import annotations

import graphene
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django.filter import DjangoFilterConnectionField
from graphql_relay import from_global_id


from .models import Organization, Project, Task, TaskComment


class OrganizationNode(DjangoObjectType):
    class Meta:
        model = Organization
        fields = ("id", "name", "slug", "contact_email", "created_at")
        interfaces = (relay.Node,)
        filter_fields: dict[str, list[str]] = {
            "slug": ["exact"],
        }


class ProjectNode(DjangoObjectType):
    task_count = graphene.Int()
    completed_tasks = graphene.Int()

    class Meta:
        model = Project
        fields = ("id", "name", "description", "status", "due_date", "created_at", "organization")
        interfaces = (relay.Node,)
        filter_fields: dict[str, list[str]] = {
            "organization__slug": ["exact"],
            "status": ["exact"],
        }

    def resolve_task_count(self, info):
        # Access the property from the model
        if hasattr(self, 'task_count'):
            return self.task_count
        return self.tasks.count()

    def resolve_completed_tasks(self, info):
        # Access the property from the model
        if hasattr(self, 'completed_tasks'):
            return self.completed_tasks
        return self.tasks.filter(status="DONE").count()


class TaskNode(DjangoObjectType):
    class Meta:
        model = Task
        fields = ("id", "title", "description", "status", "assignee_email", "due_date", "created_at", "project")
        interfaces = (relay.Node,)
        filter_fields: dict[str, list[str]] = {
            "project__organization__slug": ["exact"],
            "project__id": ["exact"],
            "status": ["exact"],
        }


class TaskCommentNode(DjangoObjectType):
    class Meta:
        model = TaskComment
        fields = ("id", "content", "author_email", "created_at", "task")
        interfaces = (relay.Node,)
        filter_fields: dict[str, list[str]] = {
            "task__id": ["exact"],
        }


class ProjectStats(graphene.ObjectType):
    task_count = graphene.Int()
    completed_tasks = graphene.Int()
    completion_rate = graphene.Float()


def get_org_or_error(organization_slug: str) -> Organization:
    try:
        return Organization.objects.get(slug=organization_slug)
    except Organization.DoesNotExist:
        # Auto-create demo-org for development convenience
        if organization_slug == "demo-org":
            return Organization.objects.create(
                name="Demo Organization",
                slug="demo-org",
                contact_email="team@demo-org.com",
            )
        raise Exception(f"Organization '{organization_slug}' not found. Please create it first.")


class Query(graphene.ObjectType):
    organizations = DjangoFilterConnectionField(OrganizationNode)
    projects = DjangoFilterConnectionField(
        ProjectNode,
        organization_slug=graphene.String(required=True),
    )
    tasks = DjangoFilterConnectionField(
        TaskNode,
        organization_slug=graphene.String(required=True),
        project_id=graphene.ID(required=False),
    )
    task_comments = DjangoFilterConnectionField(TaskCommentNode, task_id=graphene.ID(required=True))
    project_stats = graphene.Field(ProjectStats, organization_slug=graphene.String(required=True))

    def resolve_projects(self, info, organization_slug: str, **kwargs):
        org = get_org_or_error(organization_slug)
        return Project.objects.filter(organization=org)

    def resolve_tasks(self, info, organization_slug: str, project_id=None, **kwargs):
        org = get_org_or_error(organization_slug)
        qs = Task.objects.filter(project__organization=org)

        if project_id:
            _, db_project_id = from_global_id(project_id)
            qs = qs.filter(project__id=db_project_id)

        return qs


    def resolve_task_comments(self, info, task_id, **kwargs):
        _, db_task_id = from_global_id(task_id)
        return TaskComment.objects.filter(task__id=db_task_id)

    def resolve_project_stats(self, info, organization_slug: str):
        org = get_org_or_error(organization_slug)
        tasks = Task.objects.filter(project__organization=org)
        total = tasks.count()
        completed = tasks.filter(status="DONE").count()
        completion_rate = (completed / total) * 100 if total else 0
        return ProjectStats(task_count=total, completed_tasks=completed, completion_rate=completion_rate)


class CreateProject(graphene.Mutation):
    class Arguments:
        organization_slug = graphene.String(required=True)
        name = graphene.String(required=True)
        description = graphene.String(required=False)
        status = graphene.String(required=True)
        due_date = graphene.types.datetime.Date(required=False)

    project = graphene.Field(ProjectNode)

    def mutate(self, info, organization_slug: str, name: str, status: str, description: str = "", due_date=None):
        org = get_org_or_error(organization_slug)
        project = Project.objects.create(
            organization=org,
            name=name,
            status=status,
            description=description or "",
            due_date=due_date,
        )
        return CreateProject(project=project)


class UpdateProject(graphene.Mutation):
    class Arguments:
        project_id = graphene.ID(required=True)
        organization_slug = graphene.String(required=True)
        name = graphene.String(required=False)
        description = graphene.String(required=False)
        status = graphene.String(required=False)
        due_date = graphene.types.datetime.Date(required=False)

    project = graphene.Field(ProjectNode)

    def mutate(self, info, project_id: str, organization_slug: str, **kwargs):
        _, db_project_id = from_global_id(project_id)

        project = Project.objects.get(
        pk=db_project_id,
        organization__slug=organization_slug,
    )
        for field, value in kwargs.items():
            if value is not None:
                setattr(project, field, value)
        project.save()
        return UpdateProject(project=project)


from graphql_relay import from_global_id

class CreateTask(graphene.Mutation):
    class Arguments:
        project_id = graphene.ID(required=True)
        organization_slug = graphene.String(required=True)
        title = graphene.String(required=True)
        description = graphene.String(required=False)
        status = graphene.String(required=False)
        assignee_email = graphene.String(required=False)
        due_date = graphene.types.datetime.Date(required=False)

    task = graphene.Field(TaskNode)

    def mutate(
        self,
        info,
        project_id: str,
        organization_slug: str,
        title: str,
        description: str = "",
        status: str = "TODO",
        assignee_email: str | None = None,
        due_date=None,
    ):
        _, db_project_id = from_global_id(project_id)

        project = Project.objects.get(
            pk=db_project_id,
            organization__slug=organization_slug,
        )

        task = Task.objects.create(
            project=project,
            title=title,
            description=description or "",
            status=status or "TODO",
            assignee_email=assignee_email or "",
            due_date=due_date,
        )

        return CreateTask(task=task)



class UpdateTask(graphene.Mutation):
    class Arguments:
        task_id = graphene.ID(required=True)
        organization_slug = graphene.String(required=True)
        title = graphene.String(required=False)
        description = graphene.String(required=False)
        status = graphene.String(required=False)
        assignee_email = graphene.String(required=False)
        due_date = graphene.types.datetime.Date(required=False)

    task = graphene.Field(TaskNode)

    def mutate(self, info, task_id: str, organization_slug: str, **kwargs):
        _, db_task_id = from_global_id(task_id)

        task = Task.objects.get(
            pk=db_task_id,
            project__organization__slug=organization_slug,
        )

        for field, value in kwargs.items():
            if value is not None:
                setattr(task, field, value)

        task.save()
        return UpdateTask(task=task)



class AddTaskComment(graphene.Mutation):
    class Arguments:
        task_id = graphene.ID(required=True)
        organization_slug = graphene.String(required=True)
        content = graphene.String(required=True)
        author_email = graphene.String(required=True)

    comment = graphene.Field(TaskCommentNode)

    def mutate(self, info, task_id: str, organization_slug: str, content: str, author_email: str):
        _, db_task_id = from_global_id(task_id)
        task = Task.objects.get(
            pk=db_task_id,
            project__organization__slug=organization_slug,
        )
        comment = TaskComment.objects.create(task=task, content=content, author_email=author_email)
        return AddTaskComment(comment=comment)


class CreateOrganization(graphene.Mutation):
    class Arguments:
        name = graphene.String(required=True)
        slug = graphene.String(required=True)
        contact_email = graphene.String(required=True)

    organization = graphene.Field(OrganizationNode)

    def mutate(self, info, name: str, slug: str, contact_email: str):
        org, _ = Organization.objects.get_or_create(
            slug=slug,
            defaults={"name": name, "contact_email": contact_email},
        )
        return CreateOrganization(organization=org)


class Mutation(graphene.ObjectType):
    create_organization = CreateOrganization.Field()
    create_project = CreateProject.Field()
    update_project = UpdateProject.Field()
    create_task = CreateTask.Field()
    update_task = UpdateTask.Field()
    add_task_comment = AddTaskComment.Field()
