using Microsoft.EntityFrameworkCore;
using BladeCrown.API.Data;
using BladeCrown.API.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddControllers();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AppDbContext>();
        
        context.Database.EnsureCreated(); 

        if (!context.Roles.Any())
        {
            context.Roles.AddRange(
                new Role { Name = "Client" },
                new Role { Name = "Master" },
                new Role { Name = "Admin" }
            );
            context.SaveChanges();
        }

        if (!context.Services.Any())
        {
            context.Services.AddRange(
                new Service { Name = "Стрижка під насадку", Description = "Акуратна та швидка стрижка машинкою", Price = 450, DurationMinutes = 40 },
                new Service { Name = "Подовжена стрижка", Description = "Робота з середньою та довгою довжиною волосся", Price = 550, DurationMinutes = 60 },
                new Service { Name = "Стрижка", Description = "Класична або сучасна чоловіча стрижка", Price = 450, DurationMinutes = 40 },
                new Service { Name = "Комбо", Description = "Стрижка та оформлення бороди", Price = 650, DurationMinutes = 60 }
            );
            context.SaveChanges();
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Помилка під час ініціалізації бази даних.");
    }
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRouting();
app.MapControllers();

app.Run();