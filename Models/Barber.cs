namespace BladeCrown.API.Models
{
    public class Barber
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Experience { get; set; } = string.Empty;
        public string Specialty { get; set; } = string.Empty;
        public string PhotoUrl { get; set; } = "фото/default.png";
        public string Login { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty; 
        public int? UserId { get; set; } 
    }
}