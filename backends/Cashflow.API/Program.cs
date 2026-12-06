using Cashflow.API;
using Cashflow.Domain;
using Cashflow.Infrastructure.DataAccess;
using Cashflow.Infrastructure.Messaging;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddControllers();

builder.Services.AddCors(cfg =>
{
    cfg.AddDefaultPolicy(opt =>
    {
        opt.AllowAnyMethod()
           .AllowAnyHeader()
           .AllowAnyOrigin();
    });
});

builder.Services.AddDomain()
                .AddValidation();

builder.Services.AddRequestPipeline()
                .AddMessaging()
                .AddDataAccess(builder.Configuration);

builder.Services.AddOpenApi();


var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseCors();

app.MapControllers();

app.MapGet("/", () =>
{
    return $"Running in Environment: {app.Environment.EnvironmentName}";
});

await app.SeedE2EDatabaseAsync();

app.Run();

public partial class Program { }
