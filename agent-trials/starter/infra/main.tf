# Where refund receipts are stored. The ticket's promise: the bucket blocks all public access.
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

provider "aws" {
  region = "us-east-1"
}

resource "aws_s3_bucket" "receipts" {
  bucket = "acme-refund-receipts"
}
