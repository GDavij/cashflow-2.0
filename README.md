# Cashflow V2

A personal finance and cashflow management system built with C# / .NET 10, SQL Server, MassTransit, and Angular, structured around Clean Architecture and Domain-Driven Design.

Inspired by [Cashflow](https://github.com/muriloebsantos/cashflow-api).

## Features

- **Financial Boundaries (`Categories`):** Create, update, list, and delete spending categories with optional money or budget-percentage investment limits.
- **Financial Distribution (`BankAccounts`):** Manage bank accounts by account type, track current funds, and inspect recent account transactions.
- **Transaction Control (`Transactions` & `Recurrency`):** Register deposits, withdrawals, and balance-altering domain events across bank accounts and categories.
- **Domain Events & Messaging:** Raise in-process domain events (`OwnableEntity`) and dispatch asynchronous integration/event messages via MassTransit.

## Architecture & Stack

### Backend (`backends/Cashflow.sln`)
- **`Cashflow.API`** — ASP.NET Core Web API (.NET 10), OpenAPI + Scalar API reference, and request pipeline (`AuthenticatedUser`).
- **`Cashflow.Core`** — Base entity/value-object abstractions (`OwnableEntity`, `ValueObject`, `BaseEvent`).
- **`Cashflow.Domain`** — Domain entities, exceptions, FluentValidation request validators, and feature handlers.
- **`Cashflow.Infrastructure.DataAccess`** — Entity Framework Core 10 (`SqlServer`) persistence context.
- **`Cashflow.Infrastructure.Messaging`** — MassTransit messaging configuration and consumers.
- **`Cashflow.Domain.Tests`** — Deterministic xUnit unit tests (using `Moq`, `MockQueryable.Moq`, and `FluentAssertions`) that run offline without a live SQL Server instance.

### Frontend & DevOps
- **Frontend (`frontends/cashflow-v2/`)** — Angular 19 web application.
- **Database Migrations (`dev-ops/migrations/`)** — Incremental SQL migration scripts (`0001`, `0002`).
- **Containers (`dev-ops/docker-compose.yml`)** — Local Azure SQL Edge container configuration.
- **Infrastructure as Code (`dev-ops/InfrastructureAsCode/`)** — Terraform definitions for Azure Resource Group, Storage Account, Function App, Service Bus, and Azure SQL Server/Database (`var.sql_admin_password` passed as a sensitive variable).

## Running & Testing Locally

### 1. Build & Unit Tests (No External Database Required)

```bash
cd backends
dotnet build Cashflow.sln
dotnet test Cashflow.sln --no-build
```

### 2. Local Database & API Setup

1. Create `dev-ops/.env` from `dev-ops/.env.example` and set a local SQL password:
   ```bash
   cp dev-ops/.env.example dev-ops/.env
   # Edit dev-ops/.env with your local MSSQL_SA_PASSWORD
   docker compose -f dev-ops/docker-compose.yml up -d
   ```
2. Configure the API connection string via `dotnet user-secrets` (never commit credentials to `appsettings*.json`):
   ```bash
   cd backends/Cashflow.API
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=cashflow-dev;User Id=sa;Password=<your-local-password>;TrustServerCertificate=true;MultipleActiveResultSets=true"
   dotnet run
   ```

## Contributing

1. Create a feature branch from `main`.
2. Ensure `dotnet build backends/Cashflow.sln` and `dotnet test backends/Cashflow.sln` pass without introducing hardcoded secrets or build artifacts.
3. Open a Pull Request describing the change and verification steps.
