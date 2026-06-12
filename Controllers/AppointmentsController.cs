using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BladeCrown.API.Data;
using BladeCrown.API.Models;
using System.Net.Http;

namespace BladeCrown.API.Controllers
{
    [ApiController]
    [Route("api/appointments")]
    public class AppointmentsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AppointmentsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
public async Task<ActionResult<IEnumerable<Appointment>>> GetAppointments()
{
    var all = await _context.Appointments.ToListAsync();
    
    return all;
}

        [HttpGet("all")]
public async Task<ActionResult<IEnumerable<Appointment>>> GetAllAppointments()
{
    return await _context.Appointments.ToListAsync();
}

        [HttpPost]
        public async Task<IActionResult> CreateAppointment([FromBody] Appointment appointment)
        {
            if (appointment == null) return BadRequest("Некоректні дані запису.");
            
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Phone == appointment.Phone);
            
            appointment.UserId = user?.Id;

            _context.Appointments.Add(appointment);
            await _context.SaveChangesAsync();
            
            try
            {
                string botToken = "8638558581:AAGPsMSWMrMyhiulaoC6KlCRItm0c_PjhUU";
                string chatId = "721426579";
                
                string message = $"📝 НОВИЙ ЗАПИС — BladeCrown\n" +
                                 $"👤 Ім'я: {appointment.Name}\n" +
                                 $"📞 Телефон: {appointment.Phone}\n" +
                                 $"💈 Послуга: {appointment.Service}\n" +
                                 $"🧔 Барбер: {appointment.Barber}\n" +
                                 $"📅 Дата: {appointment.Date}\n" +
                                 $"⏰ Час: {appointment.Time}\n" +
                                 $"🗒️ Коментар: {(string.IsNullOrEmpty(appointment.Note) ? "—" : appointment.Note)}";

                using (var httpClient = new HttpClient())
                {
                    string url = $"https://api.telegram.org/bot{botToken}/sendMessage?chat_id={chatId}&text={Uri.EscapeDataString(message)}";
                    await httpClient.GetAsync(url);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Помилка Telegram: {ex.Message}");
            }
            
            return StatusCode(201, appointment);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAppointment(int id, [FromBody] Appointment appointment)
        {
            if (id != appointment.Id) return BadRequest("ID не збігається.");
            
            _context.Entry(appointment).State = EntityState.Modified;
            await _context.SaveChangesAsync();
            
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAppointment(int id)
        {
            var appointment = await _context.Appointments.FindAsync(id);
            if (appointment == null) return NotFound();
            
            _context.Appointments.Remove(appointment);
            await _context.SaveChangesAsync();
            
            return NoContent();
        }

        [HttpGet("my/{userId}")]
        public async Task<IActionResult> GetMy(int userId)
        {
        var list = await _context.Appointments
            .Where(a => a.UserId == userId)
            .ToListAsync();
        return Ok(list);
        }

        [HttpGet("{id}")]
public async Task<ActionResult<Appointment>> GetAppointment(int id)
{
    var appointment = await _context.Appointments.FindAsync(id);
    if (appointment == null) return NotFound();
    return appointment;
}
    }
    
}