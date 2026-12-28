# Security Policy

## Scope

`deadcall` runs locally on your machine with no network calls and no API keys. It reads text files in the directory you pass and, only when you run `deadcall fix`, rewrites matched model IDs in place.

Security reports in scope include:

- Arbitrary file read or write outside the target path (for example via symlink traversal)
- Command injection in `action.yml` or CLI argument handling
- Regular expression denial of service (ReDoS) in registry `blockers` or scanner patterns
- Supply-chain or dependency vulnerabilities

## Reporting a vulnerability

Please do not open a public issue for a security vulnerability.

Use GitHub's private vulnerability reporting on this repository:
`https://github.com/Joaquincuevas/deadcall/security/advisories/new`

Include:

- A minimal reproduction (file snippet, command, or workflow YAML)
- What you expected and what happened
- Node.js version and operating system

We aim to acknowledge reports within 72 hours and publish a fix before disclosing details.
