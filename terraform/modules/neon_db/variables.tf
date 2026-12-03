variable "env" { type = string }

variable "neon_project_id" {
  description = "Projecte de Neon (consola: acalpere)"
  type        = string
}

variable "create_branch" {
  description = "true: crea una branca pròpia per a l'entorn (dev). false: fa servir la branca per defecte (prod)."
  type        = bool
  default     = false
}

# Base de dades i rol per defecte del projecte (consola de Neon → Connect). No són secrets.
variable "database_name" { type = string }
variable "database_user" { type = string }
