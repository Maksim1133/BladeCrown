using System;

namespace BladeCrown.API.Models
{
    public class Appointment
    {
        public int Id { get; set; }
        
        public string? TicketNumber { get; set; }
        public string? Name { get; set; }
        public string? Phone { get; set; }
        public string? Service { get; set; }
        public string? Barber { get; set; }
        public string? Date { get; set; }
        public string? Time { get; set; }
        public string? Note { get; set; }
        
        public string Status { get; set; } = "Новий";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public int? UserId { get; set; }
    }
}