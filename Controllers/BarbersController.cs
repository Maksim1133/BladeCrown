using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BladeCrown.API.Data;
using BladeCrown.API.Models;

namespace BladeCrown.API.Controllers
{
    [ApiController]
    [Route("api/barbers")]
    public class BarbersController : ControllerBase
    {
        private readonly AppDbContext _context;

        public BarbersController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Barber>>> GetBarbers()
        {
            return await _context.Barbers.ToListAsync();
        }

        [HttpPost]
[HttpPost]
public async Task<IActionResult> CreateBarber([FromBody] Barber barber)
{
    // 1. Шукаємо роль Master
    var barberRole = await _context.Roles.FirstOrDefaultAsync(r => r.Name == "Master");
    
    if (barberRole == null) 
    {
        return BadRequest("Помилка: Роль 'Master' не знайдена в базі даних!");
    }

    _context.Barbers.Add(barber);
    
    var user = new User {
        Phone = barber.Login, 
        PasswordHash = barber.Password,
        FirstName = barber.Name,
        RoleId = barberRole.Id 
    };
    _context.Users.Add(user);
    
    await _context.SaveChangesAsync();
    return Ok(barber);
}

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBarber(int id)
        {
            var barber = await _context.Barbers.FindAsync(id);
            if (barber == null) return NotFound();
            
            _context.Barbers.Remove(barber);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}