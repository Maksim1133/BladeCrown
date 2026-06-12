using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BladeCrown.API.Migrations
{
    /// <inheritdoc />
    public partial class AddBarberLogin : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Login",
                table: "Barbers",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Password",
                table: "Barbers",
                type: "TEXT",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Login",
                table: "Barbers");

            migrationBuilder.DropColumn(
                name: "Password",
                table: "Barbers");
        }
    }
}
