resource "aws_dynamodb_table" "boards" {
  name         = "retro-board"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"

  attribute {
    name = "pk"
    type = "S"
  }

  attribute {
    name = "boardId"
    type = "S"
  }

  global_secondary_index {
    name            = "board-id-index"
    projection_type = "ALL"

    key_schema {
      attribute_name = "boardId"
      key_type       = "HASH"
    }
  }

  ttl {
    attribute_name = "expiresAt"
    enabled        = true
  }

  point_in_time_recovery {
    enabled = false
  }

  deletion_protection_enabled = false
}
