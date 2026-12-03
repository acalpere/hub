# PostgreSQL a Neon. Es fa servir el projecte `acalpere` que ja existeix (creat des de la consola):
#   - prod: la branca per defecte (`production`)
#   - dev:  una branca `dev` pròpia, còpia de `production` amb el seu endpoint, de manera que les
#           proves mai toquen les dades reals.
# Les cadenes de connexió es desen a SSM Parameter Store (SecureString, gratuït): una amb pooler
# per a l'app i una de directa per a les migracions d'Alembic.

terraform {
  required_providers {
    neon = { source = "kislerdm/neon" }
    aws  = { source = "hashicorp/aws" }
  }
}

# No es llegeix `data "neon_project"`: kislerdm/neon ja no es manté i falla («unknown value: build»)
# amb els plans nous de Neon. Les dades de la branca, l'endpoint i la contrasenya no en depenen.
data "neon_branches" "all" {
  project_id = var.neon_project_id
}

locals {
  # La branca per defecte (`production`); si l'API ja no marca `primary`, la branca arrel.
  primary_ids       = [for b in data.neon_branches.all.branches : b.id if b.primary]
  root_ids          = [for b in data.neon_branches.all.branches : b.id if b.parent_id == ""]
  default_branch_id = length(local.primary_ids) == 1 ? local.primary_ids[0] : one(local.root_ids)
}

data "neon_branch_endpoints" "default" {
  project_id = var.neon_project_id
  branch_id  = local.default_branch_id
}

data "neon_branch_roles" "default" {
  project_id = var.neon_project_id
  branch_id  = local.default_branch_id
}

data "neon_branch_role_password" "owner" {
  project_id = var.neon_project_id
  branch_id  = local.default_branch_id
  role_name  = var.database_user

  lifecycle {
    precondition {
      condition     = contains([for r in data.neon_branch_roles.default.roles : r.name], var.database_user)
      error_message = "El rol ${var.database_user} no existeix a la branca per defecte de Neon."
    }
  }
}

resource "neon_branch" "env" {
  count      = var.create_branch ? 1 : 0
  project_id = var.neon_project_id
  parent_id  = local.default_branch_id
  name       = var.env
}

resource "neon_endpoint" "env" {
  count                    = var.create_branch ? 1 : 0
  project_id               = var.neon_project_id
  branch_id                = neon_branch.env[0].id
  type                     = "read_write"
  autoscaling_limit_min_cu = 0.25
  autoscaling_limit_max_cu = 0.5
}

locals {
  host_direct = var.create_branch ? neon_endpoint.env[0].host : one([
    for e in data.neon_branch_endpoints.default.endpoints : e.host if e.type == "read_write"
  ])
  # Neon: el mateix endpoint amb "-pooler" al primer component és la connexió amb pooler.
  host_pooled = replace(local.host_direct, "/^([^.]+)/", "$1-pooler")

  url_template = "postgresql+psycopg://%s:%s@%%s/%s?sslmode=require"
  url_prefix = format(local.url_template, var.database_user,
  urlencode(data.neon_branch_role_password.owner.password), var.database_name)
  database_url          = format(local.url_prefix, local.host_pooled)
  database_url_unpooled = format(local.url_prefix, local.host_direct)
}

resource "aws_ssm_parameter" "database_url" {
  name  = "/acalpere/${var.env}/database_url"
  type  = "SecureString"
  value = local.database_url
}

resource "aws_ssm_parameter" "database_url_unpooled" {
  name  = "/acalpere/${var.env}/database_url_unpooled"
  type  = "SecureString"
  value = local.database_url_unpooled
}
