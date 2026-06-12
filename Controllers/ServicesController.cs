using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BladeCrown.API.Data;
using BladeCrown.API.Models;

namespace BladeCrown.API.Controllers
{
    [ApiController]
    [Route("api/services")] 
    public class ServicesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ServicesController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Service>>> GetServices()
        {
            var services = await _context.Services.ToListAsync();
            return Ok(services);
        }
    }
}