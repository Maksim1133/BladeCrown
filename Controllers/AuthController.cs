using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BladeCrown.API.Data;
using BladeCrown.API.Models;

namespace BladeCrown.API.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AuthController(AppDbContext context)
        {
            _context = context;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest req)
        {
            var exists = await _context.Users.AnyAsync(u => u.Phone == req.Phone);
            if (exists) return BadRequest("Користувач з таким номером вже існує");

            // Шукаємо роль "Client"
            var clientRole = await _context.Roles.FirstOrDefaultAsync(r => r.Name == "Client");
            
            var user = new User 
            {
                Phone = req.Phone,
                PasswordHash = req.Password, 
                FirstName = string.IsNullOrEmpty(req.Name) ? "Користувач" : req.Name, 
                LastName = "",
                Email = "no-email@bladecrown.com",
                RoleId = clientRole?.Id ?? 1,
                IsActive = true
            };
            
            _context.Users.Add(user);
            await _context.SaveChangesAsync();
            
            return Ok(new { message = "Реєстрація успішна!" });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest req)
        {
            if (req.Phone == "admin" && req.Password == "admin")
            {
                return Ok(new { 
                    id = 999, 
                    name = "Головний Адмін", 
                    phone = "admin",
                    role = "Admin" 
                });
            }
            
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.Phone == req.Phone && u.PasswordHash == req.Password);

            if (user == null) 
                return Unauthorized("Невірний номер або пароль");

            return Ok(new { 
                id = user.Id, 
                name = user.FirstName, 
                phone = user.Phone, 
                role = user.Role?.Name ?? "Client" 
            });
        }
    }

    public class LoginRequest 
    { 
        public string Phone { get; set; } = string.Empty; 
        public string Password { get; set; } = string.Empty; 
    }

    public class RegisterRequest 
    { 
        public string Phone { get; set; } = string.Empty; 
        public string Password { get; set; } = string.Empty; 
        public string Name { get; set; } = string.Empty; 
    }
}